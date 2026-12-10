from collections import Counter
from typing import Any


def aggregate_results(records: list[dict[str, Any]]) -> dict[str, Any]:
    """Deterministic Python aggregation of classified complaint records."""
    total = len(records)
    if total == 0:
        return {
            "total": 0,
            "classified": 0,
            "uncertain": 0,
            "plants": [],
            "rootCauses": [],
            "topThreePercent": 0,
            "severityBreakdown": {},
            "safetyFlaggedCount": 0,
            "discrepancies": [],
            "uncertainRecords": [],
        }

    cause_counter: Counter[str] = Counter()
    plant_counter: Counter[str] = Counter()
    severity_counter: Counter[str] = Counter()
    plant_cause_matrix: dict[str, Counter[str]] = {}

    classified_count = 0
    uncertain_count = 0
    safety_flagged = 0
    uncertain_records: list[dict[str, Any]] = []
    discrepancies: list[dict[str, Any]] = []

    for r in records:
        cause = (r.get("root_cause_category") or r.get("cause_category") or "Uncertain").strip() or "Uncertain"
        status = (r.get("classification_status") or ("Uncertain" if cause == "Uncertain" else "Classified")).strip()
        plant = (r.get("plant") or "Unknown").strip() or "Unknown"
        severity = (r.get("severity") or "Medium").strip() or "Medium"
        safety_val = str(r.get("safety_concern", "0")).strip().lower()
        is_safety = safety_val in ("1", "true", "yes")

        cause_counter[cause] += 1
        plant_counter[plant] += 1
        severity_counter[severity] += 1

        if plant not in plant_cause_matrix:
            plant_cause_matrix[plant] = Counter()
        plant_cause_matrix[plant][cause] += 1

        if is_safety:
            safety_flagged += 1

        if status == "Uncertain" or cause == "Uncertain":
            uncertain_count += 1
            uncertain_records.append(
                {
                    "complaint_id": r.get("complaint_id"),
                    "plant": plant,
                    "complaint_date": r.get("complaint_date"),
                    "symptom": r.get("symptom") or r.get("description") or r.get("ai_symptom_summary") or "Not provided",
                    "ground_truth_cause": r.get("ground_truth_cause"),
                    "confidence": r.get("confidence"),
                }
            )
        else:
            classified_count += 1

        gt = r.get("ground_truth_cause")
        if gt and gt.strip() and gt.strip() != cause:
            discrepancies.append(
                {
                    "complaint_id": r.get("complaint_id"),
                    "ai_cause": cause,
                    "ground_truth_cause": gt.strip(),
                    "confidence": r.get("confidence"),
                    "note": "AI classification differs from supplied ground truth; requires human review.",
                }
            )

    sorted_causes = sorted(cause_counter.items(), key=lambda x: (-x[1], x[0]))
    root_causes = []
    for idx, (cause, count) in enumerate(sorted_causes, start=1):
        root_causes.append(
            {
                "rank": idx,
                "cause": cause,
                "count": count,
                "percent": round((count / total) * 100, 1),
                "isTopThree": idx <= 3,
            }
        )

    top_three_count = sum(item["count"] for item in root_causes[:3])
    top_three_percent = round((top_three_count / total) * 100, 1)

    plants = [
        {"name": p, "count": c, "percent": round((c / total) * 100, 1)}
        for p, c in sorted(plant_counter.items(), key=lambda x: x[0])
    ]

    plant_comparison = {
        p: dict(counter) for p, counter in sorted(plant_cause_matrix.items(), key=lambda x: x[0])
    }

    return {
        "total": total,
        "classified": classified_count,
        "uncertain": uncertain_count,
        "plants": plants,
        "rootCauses": root_causes,
        "topThreePercent": top_three_percent,
        "topThreeCount": top_three_count,
        "severityBreakdown": dict(severity_counter),
        "safetyFlaggedCount": safety_flagged,
        "plantComparison": plant_comparison,
        "discrepancies": discrepancies,
        "uncertainRecords": uncertain_records,
    }
