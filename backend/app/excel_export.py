import io
from typing import Any
import openpyxl
from openpyxl.styles import Font, PatternFill


def build_pivot_ready_workbook(
    raw_records: list[dict[str, Any]],
    classified_records: list[dict[str, Any]],
    summary: dict[str, Any],
) -> bytes:
    """
    Build a pivot-ready Excel (.xlsx) workbook with:
    1. Original_Complaints (raw source records)
    2. Classified_Records (AI classifications & verification status)
    3. Formula_Cross_Check (COUNTIF formulas + AI vs Formula match check)
    4. PivotTable_Instructions (exact steps to insert a native Excel PivotTable)
    """
    wb = openpyxl.Workbook()
    header_fill = PatternFill(start_color="8F414F", end_color="8F414F", fill_type="solid")
    header_font = Font(color="FFFFFF", bold=True)

    # Sheet 1: Original_Complaints
    ws_raw = wb.active
    ws_raw.title = "Original_Complaints"
    raw_headers = ["complaint_id", "complaint_date", "plant", "description"]
    ws_raw.append(raw_headers)
    for cell in ws_raw[1]:
        cell.fill = header_fill
        cell.font = header_font
    for r in raw_records:
        ws_raw.append([
            r.get("complaint_id", ""),
            r.get("complaint_date", ""),
            r.get("plant", ""),
            r.get("description", ""),
        ])

    # Sheet 2: Classified_Records
    ws_cls = wb.create_sheet("Classified_Records")
    cls_headers = [
        "complaint_id",
        "plant",
        "complaint_date",
        "root_cause_category",
        "classification_status",
        "verification_status",
        "safety_concern",
        "confidence",
    ]
    ws_cls.append(cls_headers)
    for cell in ws_cls[1]:
        cell.fill = header_fill
        cell.font = header_font

    for r in classified_records:
        cause = r.get("root_cause_category") or r.get("cause_category") or "Uncertain"
        status = r.get("classification_status") or ("Uncertain" if cause == "Uncertain" else "Classified")
        ws_cls.append([
            r.get("complaint_id", ""),
            r.get("plant", ""),
            r.get("complaint_date", ""),
            cause,
            status,
            r.get("verification_status", "Pending Human Review"),
            str(r.get("safety_concern", "0")),
            str(r.get("confidence", "")),
        ])

    # Sheet 3: Formula_Cross_Check (COUNTIF against Classified_Records!D2:D{N})
    ws_fx = wb.create_sheet("Formula_Cross_Check")
    ws_fx.append([
        "Rank",
        "Root-Cause Category",
        "AI / Aggregated Count",
        "Excel COUNTIF Formula Count",
        "Difference",
        "Match Status",
        "% of Total",
    ])
    for cell in ws_fx[1]:
        cell.fill = header_fill
        cell.font = header_font

    last_row = max(2, len(classified_records) + 1)
    total_count = max(1, len(classified_records))
    for idx, item in enumerate(summary.get("rootCauses", []), start=2):
        ws_fx.append([
            item["rank"],
            item["cause"],
            item["count"],
            f'=COUNTIF(Classified_Records!$D$2:$D${last_row}, B{idx})',
            f"=C{idx}-D{idx}",
            f'=IF(E{idx}=0, "MATCH", "MISMATCH")',
            f"=D{idx}/{total_count}",
        ])

    # Sheet 4: PivotTable_Instructions
    ws_inst = wb.create_sheet("PivotTable_Instructions")
    ws_inst.append(["PrecisionWorks Case Study 131 — Native Excel PivotTable Verification Guide"])
    ws_inst["A1"].font = Font(bold=True, size=12)
    instructions = [
        "Note: openpyxl generates a pivot-ready workbook; it does not fabricate a native Excel PivotTable cache.",
        "Follow these exact steps in Microsoft Excel to create and refresh the independent PivotTable:",
        "1. Open the 'Classified_Records' sheet and select cell A1.",
        "2. Go to Insert -> PivotTable -> From Table/Range (Classified_Records!$A$1:$H$" + str(last_row) + ").",
        "3. Place the PivotTable on a new worksheet named 'Native_PivotTable'.",
        "4. Drag 'root_cause_category' to Rows.",
        "5. Drag 'complaint_id' to Values (ensure it is summarized by Count).",
        "6. Drag 'plant' (and optionally 'complaint_date') to Filters.",
        "7. Sort descending by Count of complaint_id and compare with 'Formula_Cross_Check'.",
    ]
    for line in instructions:
        ws_inst.append([line])

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return buf.getvalue()
