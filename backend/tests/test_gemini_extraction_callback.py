import json
import os
import sys
from pathlib import Path
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from app.main import STORE, app  # noqa: E402

client = TestClient(app)


def run_extraction_tests() -> None:
    os.environ["ZAPIER_WEBHOOK_URL"] = "https://hooks.zapier.com/hooks/catch/test/mock/"
    os.environ["ZAPIER_CALLBACK_SECRET"] = "test-secret-123"
    os.environ["BATCH_SIZE"] = "1"

    loaded = client.post("/api/dataset/raw/load")
    assert loaded.status_code == 200
    dataset_id = loaded.json()["dataset_id"]

    # 1. Start 2-complaint job (PW-C-0001 and PW-C-0002)
    with patch(
        "app.main.send_batch_to_zapier",
        new=AsyncMock(return_value={"status_code": 200, "ack": {"status": "success"}}),
    ):
        an = client.post("/api/analyze", json={"dataset_id": dataset_id, "test_limit": 2})
        assert an.status_code == 200
        job = an.json()
        job_id = job["job_id"]
        run_id = job["run_id"]
        assert job["total_batches"] == 2

    # 2. Batch 1: Raw Gemini string wrapped in ```json fences (PW-C-0001)
    gemini_batch_1 = """```json
{
  "extractions": [
    {
      "complaint_id": "PW-C-0001",
      "who": "Setter",
      "what": "Chatter marks on outer diameter of flange lot 14",
      "when": "2026-11-12",
      "where": { "plant": "Pune Plant 2 - Bhosari", "machine_location": "CNC-03" },
      "possible_root_cause": "Flaking cutting edge on roughing insert",
      "severity": "Medium",
      "severity_reason": "Parts affected; no safety risk stated",
      "safety_concern": false,
      "safety_details": null,
      "supporting_evidence": ["cutting edge on roughing insert showed flaking along the nose radius"],
      "missing_fields": []
    }
  ]
}
```"""

    r1 = client.post(
        "/api/webhooks/zapier-results",
        json={
            "job_id": job_id,
            "run_id": run_id,
            "batch_index": 1,
            "total_batches": 2,
            "status": "completed",
            "gemini_output": gemini_batch_1,
        },
        headers={"X-Webhook-Secret": "test-secret-123"},
    )
    assert r1.status_code == 200, r1.text
    assert r1.json()["job_status"] == "awaiting_callback"
    print("[PASS] Batch 1 markdown-fenced gemini_output parsed & classified")

    # 3. Batch 2: Ambiguous extraction (possible_root_cause: null) + safety_concern: true -> Uncertain + Safety Review Required
    gemini_batch_2 = json.dumps({
        "extractions": [
            {
                "complaint_id": "PW-C-0002",
                "who": "Operator",
                "what": "Hydraulic tailstock pressure fluctuated; sleeve slipped",
                "when": "2026-10-14",
                "where": {"plant": "Pune Plant 1 - Chakan", "machine_location": "Lathe-05"},
                "possible_root_cause": None,
                "severity": "High",
                "safety_concern": True,
                "supporting_evidence": ["hydraulic tailstock pressure gauge fluctuating"],
                "missing_fields": ["possible_root_cause"],
            }
        ]
    })

    r2 = client.post(
        "/api/webhooks/zapier-results",
        json={
            "job_id": job_id,
            "run_id": run_id,
            "batch_index": 2,
            "total_batches": 2,
            "status": "completed",
            "gemini_output": gemini_batch_2,
        },
        headers={"X-Webhook-Secret": "test-secret-123"},
    )
    assert r2.status_code == 200, r2.text
    assert r2.json()["job_status"] == "completed"

    final_job = client.get(f"/api/jobs/{job_id}").json()
    recs = final_job["results"]["records"]
    rpts = final_job["results"]["reports"]
    assert recs[0]["root_cause_category"] == "Tool Wear / Tool Breakage"
    assert recs[1]["root_cause_category"] == "Uncertain"
    assert rpts[1]["human_review_status"] == "Safety Review Required"
    assert rpts[1]["suggested_corrective_actions"].startswith("Suggested:")
    print("[PASS] Batch 2 completed job; null cause -> Uncertain, safety_concern -> Safety Review Required")

    # 4. Malformed Gemini JSON must fail job (HTTP 422, job.status == 'failed')
    with patch(
        "app.main.send_batch_to_zapier",
        new=AsyncMock(return_value={"status_code": 200, "ack": {"status": "success"}}),
    ):
        an2 = client.post("/api/analyze", json={"dataset_id": dataset_id, "test_limit": 1})
        j2 = an2.json()

    bad = client.post(
        "/api/webhooks/zapier-results",
        json={
            "job_id": j2["job_id"],
            "run_id": j2["run_id"],
            "batch_index": 1,
            "total_batches": 1,
            "status": "completed",
            "gemini_output": "not valid json {{{",
        },
        headers={"X-Webhook-Secret": "test-secret-123"},
    )
    assert bad.status_code == 422
    j2_state = client.get(f"/api/jobs/{j2['job_id']}").json()
    assert j2_state["status"] == "failed"
    print("[PASS] Malformed gemini_output rejected (HTTP 422) and marked job failed")

    # 5. Mismatched complaint_id must fail job
    with patch(
        "app.main.send_batch_to_zapier",
        new=AsyncMock(return_value={"status_code": 200, "ack": {"status": "success"}}),
    ):
        an3 = client.post("/api/analyze", json={"dataset_id": dataset_id, "test_limit": 1})
        j3 = an3.json()

    mismatch = client.post(
        "/api/webhooks/zapier-results",
        json={
            "job_id": j3["job_id"],
            "run_id": j3["run_id"],
            "batch_index": 1,
            "total_batches": 1,
            "status": "completed",
            "gemini_output": json.dumps({"extractions": [{"complaint_id": "PW-C-9999"}]}),
        },
        headers={"X-Webhook-Secret": "test-secret-123"},
    )
    assert mismatch.status_code == 422
    assert client.get(f"/api/jobs/{j3['job_id']}").json()["status"] == "failed"
    print("[PASS] Mismatched complaint_id rejected (HTTP 422) and marked job failed")

    # 6. Complete Gemini 'candidates' JSON string for PW-C-0002 (potential_root_cause: null -> Uncertain)
    with patch(
        "app.main.send_batch_to_zapier",
        new=AsyncMock(return_value={"status_code": 200, "ack": {"status": "success"}}),
    ):
        an4 = client.post("/api/analyze", json={"dataset_id": dataset_id, "test_limit": 2})
        j4 = an4.json()

    # Batch 1: PW-C-0001 via {"candidates": [...]} JSON string
    candidates_b1 = json.dumps({
        "candidates": [
            {
                "content": {
                    "parts": [
                        {
                            "text": json.dumps({
                                "extractions": [
                                    {
                                        "complaint_id": "PW-C-0001",
                                        "machine": "CNC-03",
                                        "component": "flange lot 14",
                                        "potential_root_cause": "Flaking cutting edge on roughing insert",
                                        "severity": "Medium",
                                        "safety_concern": False,
                                        "supporting_evidence": ["cutting edge on roughing insert showed flaking"],
                                    }
                                ]
                            })
                        }
                    ]
                }
            }
        ]
    })
    cb_c1 = client.post(
        "/api/webhooks/zapier-results",
        json={
            "job_id": j4["job_id"],
            "run_id": j4["run_id"],
            "batch_index": 1,
            "total_batches": 2,
            "status": "completed",
            "gemini_output": candidates_b1,
        },
        headers={"X-Webhook-Secret": "test-secret-123"},
    )
    assert cb_c1.status_code == 200, cb_c1.text

    # Batch 2: PW-C-0002 via bare candidates array [{"content": {"parts": [{"text": "..."}]}}]
    candidates_b2 = json.dumps([
        {
            "content": {
                "parts": [
                    {
                        "text": "```json\n" + json.dumps({
                            "extractions": [
                                {
                                    "complaint_id": "PW-C-0002",
                                    "machine": "Lathe-05",
                                    "component": "sleeves",
                                    "observed_problem": "Hydraulic tailstock pressure gauge fluctuating; two sleeves slipped in collet",
                                    "potential_root_cause": None,
                                    "confidence": "High",
                                    "severity": "High",
                                    "safety_concern": False,
                                    "supporting_evidence": ["hydraulic tailstock pressure gauge fluctuating"],
                                }
                            ]
                        }) + "\n```"
                    }
                ]
            }
        }
    ])
    cb_c2 = client.post(
        "/api/webhooks/zapier-results",
        json={
            "job_id": j4["job_id"],
            "run_id": j4["run_id"],
            "batch_index": 2,
            "total_batches": 2,
            "status": "completed",
            "gemini_output": candidates_b2,
        },
        headers={"X-Webhook-Secret": "test-secret-123"},
    )
    assert cb_c2.status_code == 200, cb_c2.text
    j4_final = client.get(f"/api/jobs/{j4['job_id']}").json()
    assert j4_final["status"] == "completed"
    pw2_rec = j4_final["results"]["records"][1]
    pw2_rpt = j4_final["results"]["reports"][1]
    assert pw2_rec["complaint_id"] == "PW-C-0002"
    assert pw2_rec["root_cause_category"] == "Uncertain"
    assert pw2_rpt["machine"] == "Lathe-05"
    assert pw2_rpt["component"] == "sleeves"
    print("[PASS] Gemini candidates JSON string parsed for PW-C-0002 (null cause -> Uncertain, machine=Lathe-05, component=sleeves)")

    # 7. Missing candidates/text must fail job (HTTP 422)
    with patch(
        "app.main.send_batch_to_zapier",
        new=AsyncMock(return_value={"status_code": 200, "ack": {"status": "success"}}),
    ):
        an5 = client.post("/api/analyze", json={"dataset_id": dataset_id, "test_limit": 1})
        j5 = an5.json()

    missing_text = client.post(
        "/api/webhooks/zapier-results",
        json={
            "job_id": j5["job_id"],
            "run_id": j5["run_id"],
            "batch_index": 1,
            "total_batches": 1,
            "status": "completed",
            "gemini_output": json.dumps({"candidates": [{"content": {"parts": [{}]}}]}),
        },
        headers={"X-Webhook-Secret": "test-secret-123"},
    )
    assert missing_text.status_code == 422
    assert client.get(f"/api/jobs/{j5['job_id']}").json()["status"] == "failed"
    print("[PASS] Missing candidates[0].content.parts[0].text rejected (HTTP 422) and marked job failed")

    # 8. Persistence across simulated server restart (STORE.load() from disk)
    with patch(
        "app.main.send_batch_to_zapier",
        new=AsyncMock(return_value={"status_code": 200, "ack": {"status": "success"}}),
    ):
        an6 = client.post("/api/analyze", json={"dataset_id": dataset_id, "test_limit": 1})
        j6 = an6.json()

    STORE.jobs.clear()
    assert j6["job_id"] not in STORE.jobs
    STORE.load()
    assert j6["job_id"] in STORE.jobs

    cb_persist = client.post(
        "/api/webhooks/zapier-results",
        json={
            "job_id": j6["job_id"],
            "run_id": j6["run_id"],
            "batch_index": 1,
            "total_batches": 1,
            "status": "completed",
            "gemini_output": candidates_b1,
        },
        headers={"X-Webhook-Secret": "test-secret-123"},
    )
    assert cb_persist.status_code == 200, cb_persist.text
    assert cb_persist.json()["job_status"] == "completed"
    print("[PASS] Job persisted to disk and survived simulated restart before callback")


if __name__ == "__main__":
    run_extraction_tests()
