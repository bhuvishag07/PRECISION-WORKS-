import csv
import io
from typing import Any
import openpyxl

COLUMN_ALIASES = {
    "complaint_id": ["complaint_id", "complaint id", "id", "record_id"],
    "plant": ["plant", "manufacturing_plant", "location", "site"],
    "complaint_date": ["complaint_date", "date", "incident_date", "reported_date"],
    "description": [
        "description",
        "complaint_description",
        "complaint text",
        "complaint_text",
        "notes",
        "incident_description",
        "ai_symptom_summary",
    ],
    "cause_category": ["cause_category", "predicted_cause", "root_cause_category", "root_cause"],
    "classification_status": ["classification_status", "status"],
    "ground_truth_cause": ["ground_truth_cause", "ground_truth", "expected_cause"],
    "severity": ["severity"],
    "safety_concern": ["safety_concern", "safety_flag", "safety"],
    "confidence": ["confidence"],
}

REQUIRED_COLUMNS = ["complaint_id", "plant", "complaint_date"]


def _normalize_header(h: Any) -> str:
    if h is None:
        return ""
    return str(h).strip().lower().replace("-", "_").replace(" ", "_")


def _map_columns(raw_headers: list[str]) -> tuple[dict[int, str], list[str]]:
    normalized = [_normalize_header(h) for h in raw_headers]
    col_map: dict[int, str] = {}
    found_canonical: set[str] = set()

    for idx, norm in enumerate(normalized):
        if not norm:
            continue
        matched = None
        for canonical, aliases in COLUMN_ALIASES.items():
            alias_norms = [_normalize_header(a) for a in aliases]
            if norm in alias_norms and canonical not in found_canonical:
                matched = canonical
                break
        if matched:
            col_map[idx] = matched
            found_canonical.add(matched)
        else:
            col_map[idx] = norm

    return col_map, list(found_canonical)


def parse_uploaded_file(filename: str, content: bytes) -> dict[str, Any]:
    lower = filename.lower()
    rows_raw: list[list[Any]] = []
    sheet_used: str | None = None

    if lower.endswith(".csv"):
        try:
            text = content.decode("utf-8-sig")
        except UnicodeDecodeError:
            text = content.decode("latin-1")
        reader = csv.reader(io.StringIO(text))
        rows_raw = [r for r in reader if any(str(cell).strip() for cell in r)]
    elif lower.endswith(".xlsx") or lower.endswith(".xlsm"):
        wb = openpyxl.load_workbook(io.BytesIO(content), data_only=True)
        # Prefer classified_complaints or Test_Cases if present, else active sheet
        if "classified_complaints" in wb.sheetnames:
            sheet_used = "classified_complaints"
        else:
            sheet_used = wb.sheetnames[0]
        ws = wb[sheet_used]
        for row in ws.iter_rows(values_only=True):
            if any(cell is not None and str(cell).strip() != "" for cell in row):
                rows_raw.append(list(row))
    else:
        return {
            "valid": False,
            "errors": ["Unsupported file format. Please upload a .csv or .xlsx file."],
            "records": [],
            "columns": [],
            "sheet_used": None,
        }

    if len(rows_raw) < 2:
        return {
            "valid": False,
            "errors": ["The uploaded file has no data rows (requires a header row and at least one complaint)."],
            "records": [],
            "columns": [],
            "sheet_used": sheet_used,
        }

    raw_headers = [str(h) if h is not None else "" for h in rows_raw[0]]
    col_map, found_canonical = _map_columns(raw_headers)

    errors: list[str] = []
    missing_req = [req for req in REQUIRED_COLUMNS if req not in found_canonical]
    if missing_req:
        errors.append(
            f"Missing required column(s): {', '.join(missing_req)}. "
            f"Detected columns: {', '.join(h for h in raw_headers if h)}."
        )

    if "description" not in found_canonical and "cause_category" not in found_canonical:
        errors.append(
            "Dataset must include a complaint description column (e.g., 'description', 'complaint_description', or 'notes') "
            "for AI analysis."
        )

    records: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    duplicate_ids: list[str] = []

    for row_idx, raw_row in enumerate(rows_raw[1:], start=2):
        rec: dict[str, Any] = {}
        for col_idx, val in enumerate(raw_row):
            key = col_map.get(col_idx)
            if key:
                rec[key] = "" if val is None else str(val).strip()
        cid = rec.get("complaint_id", "")
        if not cid:
            continue
        if cid in seen_ids:
            duplicate_ids.append(cid)
        seen_ids.add(cid)
        records.append(rec)

    if duplicate_ids:
        errors.append(f"Duplicate complaint_id values detected: {', '.join(duplicate_ids[:5])}.")

    return {
        "valid": len(errors) == 0,
        "errors": errors,
        "records": records,
        "columns": [h for h in raw_headers if h],
        "mapped_columns": list(col_map.values()),
        "sheet_used": sheet_used,
    }
