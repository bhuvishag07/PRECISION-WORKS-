from collections import Counter
from typing import Any


def validate_input_to_extraction(records: list[dict[str, Any]]) -> dict[str, Any]:
    """Gate 1: Validate raw input records before extraction/dispatch."""
    errors: list[str] = []
    seen_ids: set[str] = set()
    plants: set[str] = set()

    for idx, rec in enumerate(records, start=1):
        cid = str(rec.get("complaint_id", "")).strip()
        cdate = str(rec.get("complaint_date", "")).strip()
        plant = str(rec.get("plant", "")).strip()
        desc = str(rec.get("description", "")).strip()

        if not cid:
            errors.append(f"Row {idx}: missing complaint_id.")
        elif cid in seen_ids:
            errors.append(f"Row {idx}: duplicate complaint_id '{cid}'.")
        else:
            seen_ids.add(cid)

        if not cdate or len(cdate) != 10 or cdate[4] != "-" or cdate[7] != "-":
            errors.append(f"{cid or f'Row {idx}'}: invalid or missing complaint_date '{cdate}'.")
        if not plant:
            errors.append(f"{cid or f'Row {idx}'}: missing plant.")
        else:
            plants.add(plant)
        if not desc:
            errors.append(f"{cid or f'Row {idx}'}: empty description.")

    return {
        "gate": "Gate 1: Input -> Extraction",
        "passed": len(errors) == 0,
        "record_count": len(records),
        "unique_ids": len(seen_ids),
        "plants_represented": sorted(plants),
        "errors": errors[:20],
    }


def validate_extraction_to_classification(records: list[dict[str, Any]]) -> dict[str, Any]:
    """Gate 2: Validate extracted/classified records preserve IDs and uncertainty."""
    errors: list[str] = []
    warnings: list[str] = []

    for rec in records:
        cid = str(rec.get("complaint_id", "")).strip()
        if not cid:
            errors.append("Record missing complaint_id after AI stage.")
            continue
        cause = str(rec.get("root_cause_category") or rec.get("cause_category") or "").strip()
        status = str(rec.get("classification_status") or "").strip()
        evidence = rec.get("supporting_evidence") or rec.get("evidence_quote")

        if not cause and status != "Uncertain":
            warnings.append(f"{cid}: missing root_cause_category; should be marked Uncertain.")
        if cause and cause != "Uncertain" and not evidence:
            warnings.append(f"{cid}: classified as '{cause}' without supporting evidence quote.")

    return {
        "gate": "Gate 2: Extraction -> Classification",
        "passed": len(errors) == 0,
        "record_count": len(records),
        "errors": errors[:20],
        "warnings": warnings[:20],
    }


def validate_classification_to_counting(
    records: list[dict[str, Any]], summary: dict[str, Any]
) -> dict[str, Any]:
    """Gate 3: Ensure no duplicate IDs inflate counts and totals reconcile."""
    errors: list[str] = []
    ids = [str(r.get("complaint_id", "")).strip() for r in records if r.get("complaint_id")]
    id_counts = Counter(ids)
    dups = [cid for cid, cnt in id_counts.items() if cnt > 1]
    if dups:
        errors.append(f"Duplicate complaint_ids detected before counting: {', '.join(dups[:10])}")

    sum_causes = sum(item["count"] for item in summary.get("rootCauses", []))
    if sum_causes != len(records):
        errors.append(
            f"Count reconciliation mismatch: sum of category counts ({sum_causes}) != total records ({len(records)})."
        )

    return {
        "gate": "Gate 3: Classification -> Counting",
        "passed": len(errors) == 0,
        "total_records": len(records),
        "reconciled_sum": sum_causes,
        "errors": errors,
    }


def validate_counting_to_reporting(
    records: list[dict[str, Any]], reports: list[dict[str, Any]]
) -> dict[str, Any]:
    """Gate 4: Verify reports match source IDs and flag safety cases for human review."""
    errors: list[str] = []
    warnings: list[str] = []
    source_ids = {str(r.get("complaint_id", "")).strip() for r in records}

    safety_flagged_reports = 0
    for rpt in reports:
        cid = str(rpt.get("complaint_id", "")).strip()
        if cid not in source_ids:
            errors.append(f"Report '{cid}' does not match any source complaint_id.")
        is_safety = str(rpt.get("safety_concern", "")).lower() in ("1", "true", "yes")
        if is_safety:
            safety_flagged_reports += 1
            if rpt.get("human_review_status") == "Auto-Closed":
                errors.append(f"Safety-flagged report '{cid}' cannot be auto-closed.")

    if reports and len(reports) < 20:
        warnings.append(
            f"Generated {len(reports)} structured reports; Case Study 131 requires at least 20 for full submission."
        )

    return {
        "gate": "Gate 4: Counting -> Reporting",
        "passed": len(errors) == 0,
        "report_count": len(reports),
        "safety_flagged_reports": safety_flagged_reports,
        "errors": errors[:20],
        "warnings": warnings,
    }
