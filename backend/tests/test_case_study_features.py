import io
import os
import sys
from pathlib import Path
from unittest.mock import AsyncMock, patch

import openpyxl
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app.main import app  # noqa: E402

client = TestClient(app)


def run_all() -> None:
    os.environ["ZAPIER_WEBHOOK_URL"] = "https://hooks.zapier.com/hooks/catch/test/mock/"
    os.environ["ZAPIER_CALLBACK_SECRET"] = "test-secret-123"
    os.environ["BATCH_SIZE"] = "1"  # Approved Zapier architecture: 1 complaint per execution

    # 1. Raw dataset endpoint & Gate 1 validation
    raw = client.get("/api/dataset/raw")
    assert raw.status_code == 200
    raw_data = raw.json()
    assert raw_data["validation"]["passed"] is True
    assert raw_data["validation"]["record_count"] == 100
    assert raw_data["validation"]["unique_ids"] == 100
    assert len(raw_data["validation"]["plants_represented"]) == 3
    print("[PASS] GET /api/dataset/raw (100 unique IDs, 3 plants, Gate 1 passed)")

    # 2. Raw exports (CSV & JSON)
    exp_csv = client.get("/api/export/raw/csv")
    assert exp_csv.status_code == 200 and "PW-C-0001" in exp_csv.text
    exp_json = client.get("/api/export/raw/json")
    assert exp_json.status_code == 200 and len(exp_json.json()["complaints"]) == 100
    print("[PASS] GET /api/export/raw/csv and /json")

    # 3. Load raw dataset and start 2-record test with BATCH_SIZE=1 (2 Zapier batches)
    loaded = client.post("/api/dataset/raw/load")
    assert loaded.status_code == 200
    dataset_id = loaded.json()["dataset_id"]

    with patch(
        "app.main.send_batch_to_zapier",
        new=AsyncMock(return_value={"status_code": 200, "ack": {"status": "success"}}),
    ):
        an = client.post("/api/analyze", json={"dataset_id": dataset_id, "test_limit": 2})
        assert an.status_code == 200
        job = an.json()
        assert job["total_batches"] == 2
        job_id = job["job_id"]
        run_id = job["run_id"]
    print("[PASS] POST /api/analyze with BATCH_SIZE=1 dispatched 2 batches")

    # 4. Callback Batch 1 & duplicate check
    b1 = {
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
                "supporting_evidence": "cutting edge on roughing insert showed flaking",
                "severity": "Medium",
                "safety_concern": "0",
                "confidence": "0.94",
            }
        ],
        "incident_reports": [
            {
                "complaint_id": "PW-C-0001",
                "plant": "Pune Plant 2 - Bhosari",
                "complaint_date": "2026-11-12",
                "root_cause_category": "Tool Wear / Tool Breakage",
                "severity": "Medium",
                "safety_concern": "0",
                "incident_summary": "Chatter marks and flaking insert on CNC-03.",
                "suggested_corrective_actions": "Suggested: Replace roughing insert.",
            }
        ],
    }
    r1 = client.post("/api/webhooks/zapier-results", json=b1, headers={"X-Webhook-Secret": "test-secret-123"})
    assert r1.status_code == 200 and r1.json()["job_status"] == "awaiting_callback"
    dup = client.post("/api/webhooks/zapier-results", json=b1, headers={"X-Webhook-Secret": "test-secret-123"})
    assert dup.status_code == 200 and dup.json()["duplicate"] is True
    print("[PASS] Batch 1 accepted & duplicate ignored")

    # 5. Callback Batch 2 completes job & runs all 4 validation gates
    b2 = {
        "job_id": job_id,
        "run_id": run_id,
        "batch_index": 2,
        "total_batches": 2,
        "status": "completed",
        "classified_records": [
            {
                "complaint_id": "PW-C-0002",
                "complaint_date": "2026-10-14",
                "plant": "Pune Plant 1 - Chakan",
                "root_cause_category": "Fixture / Clamping Issue",
                "classification_status": "Classified",
                "supporting_evidence": "hydraulic tailstock pressure gauge fluctuating",
                "severity": "High",
                "safety_concern": "0",
                "confidence": "0.92",
            }
        ],
        "incident_reports": [
            {
                "complaint_id": "PW-C-0002",
                "plant": "Pune Plant 1 - Chakan",
                "complaint_date": "2026-10-14",
                "root_cause_category": "Fixture / Clamping Issue",
                "severity": "High",
                "safety_concern": "0",
                "incident_summary": "Hydraulic tailstock pressure fluctuated on Lathe-05.",
                "suggested_corrective_actions": "Suggested: Inspect hydraulic pressure valve.",
            }
        ],
    }
    r2 = client.post("/api/webhooks/zapier-results", json=b2, headers={"X-Webhook-Secret": "test-secret-123"})
    assert r2.status_code == 200 and r2.json()["job_status"] == "completed"
    job_detail = client.get(f"/api/jobs/{job_id}").json()
    assert len(job_detail["gate_logs"]) == 4
    print("[PASS] Batch 2 completed job and ran all 4 validation gates")

    # 6. Pivot-ready Excel workbook export
    px = client.get(f"/api/export/pivot-workbook?job_id={job_id}")
    assert px.status_code == 200
    wb = openpyxl.load_workbook(io.BytesIO(px.content))
    assert set(wb.sheetnames) == {
        "Original_Complaints",
        "Classified_Records",
        "Formula_Cross_Check",
        "PivotTable_Instructions",
    }
    print("[PASS] GET /api/export/pivot-workbook generated 4-sheet pivot-ready .xlsx")


if __name__ == "__main__":
    run_all()
