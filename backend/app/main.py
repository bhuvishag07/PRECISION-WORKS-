import asyncio
import csv
import hmac
import io
import json
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from fastapi import FastAPI, File, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from .aggregator import aggregate_results
from .excel_export import build_pivot_ready_workbook
from .extractor_processor import (
    GeminiExtractionError,
    parse_gemini_extractions,
    transform_extractions_to_results,
)
from .job_store import PersistentStore
from .parser import parse_uploaded_file
from .validation_gates import (
    validate_classification_to_counting,
    validate_counting_to_reporting,
    validate_extraction_to_classification,
    validate_input_to_extraction,
)
from .zapier_client import ZapierNotConfiguredError, send_batch_to_zapier

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(dotenv_path=BASE_DIR / ".env")

RAW_JSON_PATH = BASE_DIR / "data" / "precisionworks_raw_complaints.json"
RAW_CSV_PATH = BASE_DIR / "data" / "precisionworks_raw_complaints.csv"

app = FastAPI(
    title="PrecisionWorks AI Complaint Analysis API",
    version="1.2.0",
    description="FastAPI backend orchestrating dataset upload, Zapier + Gemini workflow execution, validation gates, and pivot-ready exports.",
)

allowed_origins = [
    o.strip()
    for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Persistent file-backed stores for active session datasets and analysis jobs
STORE = PersistentStore(BASE_DIR / "data" / "runtime_state.json")
DATASETS: dict[str, dict[str, Any]] = STORE.datasets
JOBS: dict[str, dict[str, Any]] = STORE.jobs


class AnalyzeRequest(BaseModel):
    dataset_id: str
    test_limit: int | None = None


class ReviewUpdateRequest(BaseModel):
    job_id: str | None = None
    review_status: str
    reviewer_note: str | None = None


class ZapierCallbackPayload(BaseModel):
    job_id: str
    run_id: str
    batch_index: int = Field(ge=1)
    total_batches: int = Field(ge=1)
    status: str = "completed"
    classified_records: list[dict[str, Any]] = Field(default_factory=list)
    incident_reports: list[dict[str, Any]] = Field(default_factory=list)
    gemini_output: str | dict[str, Any] | list[Any] | None = None
    extractions: list[dict[str, Any]] | None = None
    error: str | None = None


def _load_raw_dataset() -> dict[str, Any]:
    if not RAW_JSON_PATH.exists():
        raise HTTPException(status_code=404, detail="Raw dataset file not found.")
    with open(RAW_JSON_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


@app.get("/api/health")
def health_check() -> dict[str, Any]:
    zapier_url = os.getenv("ZAPIER_WEBHOOK_URL", "").strip()
    callback_secret = os.getenv("ZAPIER_CALLBACK_SECRET", "").strip()
    return {
        "status": "ok",
        "zapier_configured": bool(zapier_url),
        "callback_secret_configured": bool(callback_secret),
        "batch_size": int(os.getenv("BATCH_SIZE", "1")),
        "timeout_seconds": int(os.getenv("REQUEST_TIMEOUT_SECONDS", "60")),
        "ai_provider": "Google Gemini (via Zapier 4-step workflow)",
    }


@app.get("/api/dataset/raw")
def get_raw_dataset() -> dict[str, Any]:
    data = _load_raw_dataset()
    complaints = data.get("complaints", [])
    gate1 = validate_input_to_extraction(complaints)
    return {
        "run_id": data.get("run_id"),
        "synthetic_notice": "All 100 complaint records are synthetic data created for Case Study 131.",
        "validation": gate1,
        "complaints": complaints,
    }


@app.post("/api/dataset/raw/load")
def load_raw_dataset_into_session() -> dict[str, Any]:
    data = _load_raw_dataset()
    complaints = data.get("complaints", [])
    gate1 = validate_input_to_extraction(complaints)
    if not gate1["passed"]:
        raise HTTPException(status_code=400, detail={"errors": gate1["errors"]})

    dataset_id = str(uuid.uuid4())
    DATASETS[dataset_id] = {
        "dataset_id": dataset_id,
        "filename": "precisionworks_raw_complaints.json",
        "file_size": RAW_JSON_PATH.stat().st_size,
        "uploaded_at": datetime.now(timezone.utc).isoformat(),
        "records": complaints,
        "columns": ["complaint_id", "complaint_date", "plant", "description"],
        "sheet_used": None,
        "gate1": gate1,
    }
    STORE.save()
    return {
        "dataset_id": dataset_id,
        "filename": "precisionworks_raw_complaints.json",
        "row_count": len(complaints),
        "validation": gate1,
    }


@app.get("/api/export/raw/{fmt}")
def export_raw_dataset(fmt: str) -> StreamingResponse:
    fmt_lower = fmt.lower()
    if fmt_lower == "json":
        if not RAW_JSON_PATH.exists():
            raise HTTPException(status_code=404, detail="Raw JSON dataset not found.")
        content = RAW_JSON_PATH.read_bytes()
        return StreamingResponse(
            io.BytesIO(content),
            media_type="application/json",
            headers={"Content-Disposition": 'attachment; filename="precisionworks_raw_complaints.json"'},
        )
    if fmt_lower == "csv":
        if not RAW_CSV_PATH.exists():
            raise HTTPException(status_code=404, detail="Raw CSV dataset not found.")
        content = RAW_CSV_PATH.read_bytes()
        return StreamingResponse(
            io.BytesIO(content),
            media_type="text/csv",
            headers={"Content-Disposition": 'attachment; filename="precisionworks_raw_complaints.csv"'},
        )
    raise HTTPException(status_code=400, detail="Format must be 'csv' or 'json'.")


@app.post("/api/upload/preview")
async def upload_preview(file: UploadFile = File(...)) -> dict[str, Any]:
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided.")

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    parsed = parse_uploaded_file(file.filename, content)
    dataset_id = str(uuid.uuid4())

    if parsed["valid"]:
        DATASETS[dataset_id] = {
            "dataset_id": dataset_id,
            "filename": file.filename,
            "file_size": len(content),
            "uploaded_at": datetime.now(timezone.utc).isoformat(),
            "records": parsed["records"],
            "columns": parsed["columns"],
            "sheet_used": parsed.get("sheet_used"),
        }
        STORE.save()

    return {
        "dataset_id": dataset_id if parsed["valid"] else None,
        "filename": file.filename,
        "file_size": len(content),
        "valid": parsed["valid"],
        "errors": parsed["errors"],
        "row_count": len(parsed["records"]),
        "columns": parsed["columns"],
        "sheet_used": parsed.get("sheet_used"),
        "preview": parsed["records"][:10],
    }


async def _dispatch_batches(job_id: str, batch_indices: list[int] | None = None) -> None:
    job = JOBS[job_id]
    batches = job["batches"]
    total_batches = len(batches)

    zapier_url = os.getenv("ZAPIER_WEBHOOK_URL", "").strip()
    if not zapier_url:
        job["status"] = "not_configured"
        job["stage"] = "Configuration Required"
        job["error"] = (
            "ZAPIER_WEBHOOK_URL is not configured in backend/.env. "
            "Add your Zapier Catch Hook URL to dispatch complaints for Gemini processing."
        )
        return

    indices_to_send = batch_indices if batch_indices is not None else list(range(1, total_batches + 1))

    try:
        for idx in indices_to_send:
            if idx in job["received_batches"]:
                continue
            batch = batches[idx - 1]
            job["current_batch"] = idx
            job["status"] = "processing"
            job["stage"] = f"Dispatching Batch {idx}/{total_batches} to Zapier Catch Hook"

            await send_batch_to_zapier(
                batch=batch,
                job_id=job_id,
                run_id=job["run_id"],
                batch_index=idx,
                total_batches=total_batches,
            )
            if idx not in job["dispatched_batches"]:
                job["dispatched_batches"].append(idx)
            job["failed_batches"].pop(idx, None)

        if job["status"] not in ("completed", "failed"):
            job["status"] = "awaiting_callback"
            job["stage"] = (
                f"Awaiting Zapier + Gemini Results ({len(job['received_batches'])}/{total_batches} batches returned)"
            )
    except ZapierNotConfiguredError as exc:
        job["status"] = "not_configured"
        job["stage"] = "Configuration Required"
        job["error"] = str(exc)
    except Exception as exc:
        job["status"] = "failed"
        job["stage"] = "Error"
        job["error"] = str(exc)
    finally:
        STORE.save()


@app.post("/api/analyze")
async def start_analysis(req: AnalyzeRequest) -> dict[str, Any]:
    dataset = DATASETS.get(req.dataset_id)
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found. Please re-upload the file.")

    records = dataset["records"]
    if req.test_limit and req.test_limit > 0:
        records = records[: req.test_limit]

    gate1 = validate_input_to_extraction(records)
    batch_size = max(1, int(os.getenv("BATCH_SIZE", "1")))
    batches = [records[i : i + batch_size] for i in range(0, len(records), batch_size)]

    job_id = str(uuid.uuid4())
    run_id = f"RUN-{datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S')}"

    JOBS[job_id] = {
        "job_id": job_id,
        "run_id": run_id,
        "dataset_id": req.dataset_id,
        "filename": dataset["filename"],
        "total_count": len(records),
        "processed_count": 0,
        "current_batch": 0,
        "total_batches": len(batches),
        "batches": batches,
        "dispatched_batches": [],
        "received_batches": {},
        "failed_batches": {},
        "gate_logs": [gate1],
        "status": "queued",
        "stage": "Queued",
        "started_at": datetime.now(timezone.utc).isoformat(),
        "completed_at": None,
        "error": None,
        "results": None,
    }
    STORE.save()

    asyncio.create_task(_dispatch_batches(job_id))
    return {"job_id": job_id, "run_id": run_id, "total_count": len(records), "total_batches": len(batches)}


@app.post("/api/jobs/{job_id}/retry-failed")
async def retry_failed_batches(job_id: str) -> dict[str, Any]:
    job = JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Analysis job not found.")

    failed_indices = sorted(job["failed_batches"].keys())
    if not failed_indices:
        missing_indices = [
            i for i in range(1, job["total_batches"] + 1) if i not in job["received_batches"]
        ]
        failed_indices = missing_indices

    if not failed_indices:
        return {"retried": 0, "message": "No failed or missing batches to retry."}

    job["error"] = None
    asyncio.create_task(_dispatch_batches(job_id, batch_indices=failed_indices))
    return {"retried": len(failed_indices), "batch_indices": failed_indices}


@app.post("/api/webhooks/zapier-results")
async def receive_zapier_results(
    payload: ZapierCallbackPayload,
    x_webhook_secret: str | None = Header(default=None, alias="X-Webhook-Secret"),
) -> dict[str, Any]:
    expected_secret = os.getenv("ZAPIER_CALLBACK_SECRET", "").strip()
    if expected_secret:
        if not x_webhook_secret or not hmac.compare_digest(x_webhook_secret, expected_secret):
            raise HTTPException(status_code=401, detail="Unauthorized Zapier callback secret.")

    job_id = payload.job_id.strip()
    run_id = payload.run_id.strip()

    job = JOBS.get(job_id)
    if not job:
        STORE.load()
        job = JOBS.get(job_id)
    if not job:
        raise HTTPException(
            status_code=404,
            detail=f"Job not found for callback (job_id={job_id}).",
        )

    if job["run_id"] != run_id:
        raise HTTPException(status_code=400, detail="run_id mismatch for the specified job_id.")

    if payload.total_batches != job["total_batches"] or payload.batch_index > job["total_batches"]:
        raise HTTPException(status_code=400, detail="Invalid batch_index or total_batches for job.")

    # Duplicate batch protection
    if payload.batch_index in job["received_batches"]:
        return {
            "accepted": False,
            "duplicate": True,
            "job_id": payload.job_id,
            "batch_index": payload.batch_index,
            "message": "Duplicate batch ignored; already recorded.",
        }

    # Failed batch handling
    normalized_status = payload.status.strip().lower()
    if normalized_status in ("failed", "error"):
        err_msg = payload.error or f"Batch {payload.batch_index} failed in Zapier workflow."
        job["failed_batches"][payload.batch_index] = err_msg
        job["status"] = "failed"
        job["stage"] = f"Error in Batch {payload.batch_index}"
        job["error"] = err_msg
        return {
            "accepted": True,
            "status": "failed",
            "job_id": payload.job_id,
            "batch_index": payload.batch_index,
        }

    classified_records = payload.classified_records
    incident_reports = payload.incident_reports

    # Transform raw Gemini Step 3 extraction output if classified_records not pre-built
    if not classified_records and (payload.gemini_output is not None or payload.extractions is not None):
        expected_batch = job["batches"][payload.batch_index - 1]
        try:
            ext_list = parse_gemini_extractions(payload.gemini_output, payload.extractions)
            classified_records, incident_reports = transform_extractions_to_results(
                ext_list, expected_batch
            )
        except GeminiExtractionError as exc:
            err_msg = f"Invalid Gemini extraction in Batch {payload.batch_index}: {exc}"
            job["failed_batches"][payload.batch_index] = err_msg
            job["status"] = "failed"
            job["stage"] = f"Error in Batch {payload.batch_index}"
            job["error"] = err_msg
            STORE.save()
            raise HTTPException(status_code=422, detail=err_msg) from exc

    if not classified_records:
        err_msg = f"Batch {payload.batch_index} returned no classified_records or valid extractions."
        job["failed_batches"][payload.batch_index] = err_msg
        job["status"] = "failed"
        job["stage"] = f"Error in Batch {payload.batch_index}"
        job["error"] = err_msg
        STORE.save()
        raise HTTPException(status_code=422, detail=err_msg)

    normalized_reports = []
    for rpt in incident_reports:
        rpt_copy = dict(rpt)
        rpt_copy.setdefault("human_review_status", "Pending Review")
        normalized_reports.append(rpt_copy)

    job["received_batches"][payload.batch_index] = {
        "records": classified_records,
        "reports": normalized_reports,
    }

    job["processed_count"] = sum(
        len(b["records"]) for b in job["received_batches"].values()
    )

    # Aggregate only when ALL expected batches have returned and no batch has failed
    if len(job["received_batches"]) == job["total_batches"] and not job["failed_batches"]:
        all_records: list[dict[str, Any]] = []
        all_reports: list[dict[str, Any]] = []
        for b_idx in sorted(job["received_batches"].keys()):
            batch_data = job["received_batches"][b_idx]
            all_records.extend(batch_data["records"])
            all_reports.extend(batch_data["reports"])

        gate2 = validate_extraction_to_classification(all_records)
        job["stage"] = "Deterministic Aggregation & Verification"
        summary = aggregate_results(all_records)
        gate3 = validate_classification_to_counting(all_records, summary)
        gate4 = validate_counting_to_reporting(all_records, all_reports)

        job["gate_logs"] = [job["gate_logs"][0], gate2, gate3, gate4]
        job["results"] = {
            "records": all_records,
            "reports": all_reports,
            "summary": summary,
            "gate_logs": job["gate_logs"],
        }
        job["stage"] = "Completed"
        job["status"] = "completed"
        job["completed_at"] = datetime.now(timezone.utc).isoformat()
    else:
        job["stage"] = (
            f"Awaiting Zapier + Gemini Results ({len(job['received_batches'])}/{job['total_batches']} batches returned)"
        )

    STORE.save()
    return {
        "accepted": True,
        "duplicate": False,
        "job_id": payload.job_id,
        "batch_index": payload.batch_index,
        "job_status": job["status"],
        "received_batches": len(job["received_batches"]),
        "total_batches": job["total_batches"],
    }


@app.get("/api/jobs/{job_id}")
def get_job_status(job_id: str) -> dict[str, Any]:
    job = JOBS.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Analysis job not found.")
    # Exclude internal raw batches list from status payload for brevity
    return {k: v for k, v in job.items() if k != "batches"}


@app.post("/api/reports/{complaint_id}/review")
def update_report_review(complaint_id: str, req: ReviewUpdateRequest) -> dict[str, Any]:
    if req.job_id and req.job_id in JOBS:
        job = JOBS[req.job_id]
        results = job.get("results") or {}
        for rpt in results.get("reports", []):
            if rpt.get("complaint_id") == complaint_id:
                rpt["human_review_status"] = req.review_status
                if req.reviewer_note is not None:
                    rpt["reviewer_note"] = req.reviewer_note
                STORE.save()
                return {"updated": True, "complaint_id": complaint_id, "review_status": req.review_status}
    return {"updated": True, "complaint_id": complaint_id, "review_status": req.review_status}


@app.get("/api/export/csv/{job_id}")
def export_reports_csv(job_id: str) -> StreamingResponse:
    job = JOBS.get(job_id)
    if not job or not job.get("results"):
        raise HTTPException(status_code=404, detail="Completed job results not found.")

    reports = job["results"].get("reports") or job["results"].get("records") or []
    buf = io.StringIO()
    fieldnames = [
        "complaint_id",
        "plant",
        "complaint_date",
        "root_cause_category",
        "severity",
        "supporting_evidence",
        "ai_summary",
        "suggested_action",
        "human_review_status",
    ]
    writer = csv.DictWriter(buf, fieldnames=fieldnames)
    writer.writeheader()
    for r in reports:
        writer.writerow(
            {
                "complaint_id": r.get("complaint_id", ""),
                "plant": r.get("plant", ""),
                "complaint_date": r.get("complaint_date", ""),
                "root_cause_category": r.get("root_cause_category") or r.get("cause_category", ""),
                "severity": r.get("severity", ""),
                "supporting_evidence": r.get("supporting_evidence") or r.get("evidence_quote", ""),
                "ai_summary": r.get("incident_summary") or r.get("root_cause_statement", ""),
                "suggested_action": r.get("suggested_corrective_actions", ""),
                "human_review_status": r.get("human_review_status", "Pending Review"),
            }
        )

    buf.seek(0)
    return StreamingResponse(
        iter([buf.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="precisionworks_reports_{job_id[:8]}.csv"'},
    )


@app.get("/api/export/pivot-workbook")
def export_pivot_workbook(job_id: str | None = None) -> StreamingResponse:
    raw_data = _load_raw_dataset().get("complaints", [])
    if job_id and job_id in JOBS and JOBS[job_id].get("results"):
        results = JOBS[job_id]["results"]
        classified = results.get("records", [])
        summary = results.get("summary", {})
        fname = f"precisionworks_pivot_ready_{job_id[:8]}.xlsx"
    else:
        # Export pivot-ready workbook for the raw dataset (pending classification)
        classified = [
            {
                "complaint_id": r["complaint_id"],
                "plant": r["plant"],
                "complaint_date": r["complaint_date"],
                "root_cause_category": "Pending Classification",
                "classification_status": "Pending",
                "verification_status": "Pending",
                "safety_concern": "0",
                "confidence": "",
            }
            for r in raw_data
        ]
        summary = aggregate_results(classified)
        fname = "precisionworks_pivot_ready_raw.xlsx"

    xlsx_bytes = build_pivot_ready_workbook(raw_data, classified, summary)
    return StreamingResponse(
        io.BytesIO(xlsx_bytes),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{fname}"'},
    )
