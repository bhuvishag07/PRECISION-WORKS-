import asyncio
import json
import os
import sys
from pathlib import Path
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app.main import JOBS, app  # noqa: E402

client = TestClient(app)


def run_tests() -> None:
    os.environ["ZAPIER_WEBHOOK_URL"] = "https://hooks.zapier.com/hooks/catch/test/mock/"
    os.environ["ZAPIER_CALLBACK_SECRET"] = "test-secret-123"
    os.environ["BATCH_SIZE"] = "3"  # Forces 2 batches for 5 complaints (3 + 2)

    csv_path = Path(__file__).resolve().parent.parent / "data" / "precisionworks_raw_complaints.csv"
    assert csv_path.exists(), f"Missing {csv_path}"

    # 1. Health check
    h = client.get("/api/health")
    assert h.status_code == 200
    assert h.json()["zapier_configured"] is True
    assert h.json()["callback_secret_configured"] is True
    print("[PASS] /api/health")

    # 2. Upload real raw CSV (100 rows)
    with open(csv_path, "rb") as f:
        up = client.post(
            "/api/upload/preview",
            files={"file": ("precisionworks_raw_complaints.csv", f, "text/csv")},
        )
    assert up.status_code == 200, up.text
    up_data = up.json()
    assert up_data["valid"] is True
    assert up_data["row_count"] == 100
    dataset_id = up_data["dataset_id"]
    print("[PASS] /api/upload/preview (100 raw complaints validated)")

    # 3. Start 5-complaint multi-batch job (batch_size=3 -> 2 batches)
    with patch(
        "app.main.send_batch_to_zapier",
        new=AsyncMock(return_value={"status_code": 200, "ack": {"status": "success"}}),
    ):
        an = client.post("/api/analyze", json={"dataset_id": dataset_id, "test_limit": 5})
        assert an.status_code == 200, an.text
        job_info = an.json()
        job_id = job_info["job_id"]
        run_id = job_info["run_id"]
        assert job_info["total_count"] == 5

    job_state = client.get(f"/api/jobs/{job_id}").json()
    assert job_state["status"] == "awaiting_callback"
    assert job_state["total_batches"] == 2
    assert job_state["dispatched_batches"] == [1, 2]
    print("[PASS] /api/analyze dispatched 2 batches and entered awaiting_callback")

    # 4. Reject unauthorized callback
    unauth = client.post(
        "/api/webhooks/zapier-results",
        json={
            "job_id": job_id,
            "run_id": run_id,
            "batch_index": 1,
            "total_batches": 2,
            "status": "completed",
            "classified_records": [],
            "incident_reports": [],
        },
        headers={"X-Webhook-Secret": "wrong-secret"},
    )
    assert unauth.status_code == 401
    print("[PASS] Unauthorized callback rejected (HTTP 401)")

    # 5. Deliver Batch 1 (3 records)
    batch1_payload = {
        "job_id": job_id,
        "run_id": run_id,
        "batch_index": 1,
        "total_batches": 2,
        "status": "completed",
        "classified_records": [
            {
                "complaint_id": "PW-C-0001",
                "complaint_date": "2026-11-12",
                "plant": "Pune Plant 2 - Bhosari",
                "root_cause_category": "Tool Wear / Tool Breakage",
                "classification_status": "Classified",
                "severity": "Medium",
                "safety_concern": "0",
            },
            {
                "complaint_id": "PW-C-0002",
                "complaint_date": "2026-10-14",
                "plant": "Pune Plant 1 - Chakan",
                "root_cause_category": "Fixture / Clamping Issue",
                "classification_status": "Classified",
                "severity": "High",
                "safety_concern": "0",
            },
            {
                "complaint_id": "PW-C-0003",
                "complaint_date": "2026-11-07",
                "plant": "Pune Plant 1 - Chakan",
                "root_cause_category": "Coolant System Failure",
                "classification_status": "Classified",
                "severity": "Medium",
                "safety_concern": "0",
            },
        ],
        "incident_reports": [
            {
                "complaint_id": "PW-C-0002",
                "plant": "Pune Plant 1 - Chakan",
                "complaint_date": "2026-10-14",
                "root_cause_category": "Fixture / Clamping Issue",
                "severity": "High",
                "incident_summary": "Hydraulic tailstock pressure fluctuated during finish turning.",
                "suggested_corrective_actions": "Suggested: Inspect hydraulic pressure regulator.",
            }
        ],
    }
    cb1 = client.post(
        "/api/webhooks/zapier-results",
        json=batch1_payload,
        headers={"X-Webhook-Secret": "test-secret-123"},
    )
    assert cb1.status_code == 200
    assert cb1.json()["job_status"] == "awaiting_callback"
    assert client.get(f"/api/jobs/{job_id}").json()["results"] is None
    print("[PASS] Batch 1 stored; job remains awaiting_callback (not prematurely aggregated)")

    # 6. Duplicate Batch 1 protection
    dup = client.post(
        "/api/webhooks/zapier-results",
        json=batch1_payload,
        headers={"X-Webhook-Secret": "test-secret-123"},
    )
    assert dup.status_code == 200
    assert dup.json()["duplicate"] is True
    assert client.get(f"/api/jobs/{job_id}").json()["processed_count"] == 3
    print("[PASS] Duplicate Batch 1 ignored without double-counting")

    # 7. Deliver Batch 2 (2 records) -> triggers aggregation & completion
    batch2_payload = {
        "job_id": job_id,
        "run_id": run_id,
        "batch_index": 2,
        "total_batches": 2,
        "status": "completed",
        "classified_records": [
            {
                "complaint_id": "PW-C-0004",
                "complaint_date": "2026-11-22",
                "plant": "Pune Plant 2 - Bhosari",
                "root_cause_category": "Incorrect Machine Setup / Offset",
                "classification_status": "Classified",
                "severity": "Medium",
                "safety_concern": "0",
            },
            {
                "complaint_id": "PW-C-0005",
                "complaint_date": "2026-09-08",
                "plant": "Pune Plant 1 - Chakan",
                "root_cause_category": "Spindle / Bearing Fault",
                "classification_status": "Classified",
                "severity": "High",
                "safety_concern": "0",
            },
        ],
        "incident_reports": [],
    }
    cb2 = client.post(
        "/api/webhooks/zapier-results",
        json=batch2_payload,
        headers={"X-Webhook-Secret": "test-secret-123"},
    )
    assert cb2.status_code == 200
    assert cb2.json()["job_status"] == "completed"

    final_job = client.get(f"/api/jobs/{job_id}").json()
    assert final_job["status"] == "completed"
    assert final_job["processed_count"] == 5
    assert {"records", "reports", "summary"}.issubset(final_job["results"].keys())
    assert len(final_job["results"]["records"]) == 5
    assert final_job["results"]["summary"]["total"] == 5
    print("[PASS] Batch 2 completed job with {records, reports, summary}")

    # 8. Failed batch handling on a new job
    with patch(
        "app.main.send_batch_to_zapier",
        new=AsyncMock(return_value={"status_code": 200, "ack": {"status": "success"}}),
    ):
        an2 = client.post("/api/analyze", json={"dataset_id": dataset_id, "test_limit": 3})
        j2 = an2.json()
    fail_cb = client.post(
        "/api/webhooks/zapier-results",
        json={
            "job_id": j2["job_id"],
            "run_id": j2["run_id"],
            "batch_index": 1,
            "total_batches": 1,
            "status": "failed",
            "error": "Gemini quota exceeded in Zapier step",
        },
        headers={"X-Webhook-Secret": "test-secret-123"},
    )
    assert fail_cb.status_code == 200
    j2_state = client.get(f"/api/jobs/{j2['job_id']}").json()
    assert j2_state["status"] == "failed"
    assert "Gemini quota exceeded" in j2_state["error"]
    print("[PASS] Failed batch handled safely without fake aggregation")


if __name__ == "__main__":
    run_tests()
