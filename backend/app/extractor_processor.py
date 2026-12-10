import json
import re
from typing import Any

# Standardised 10 Case Study 131 root-cause categories & deterministic keyword rules
CATEGORY_RULES: list[tuple[str, tuple[str, ...]]] = [
    ("Tool Wear / Tool Breakage", ("tool", "insert", "end mill", "tap", "drill", "cutter", "flank wear", "chipped", "snapped", "breakage", "carbide", "cbn")),
    ("Fixture / Clamping Issue", ("fixture", "clamp", "vise", "jaw", "collet", "chuck", "dowel", "t-slot", "workholding", "vacuum", "tailstock")),
    ("Coolant System Failure", ("coolant", "nozzle", "pump", "mist", "chiller", "sump", "emulsion", "strainer", "swarf blocked")),
    ("Incorrect Machine Setup / Offset", ("offset", "datum", "g54", "g55", "zero", "overhang", "tool length", "presetter", "setup", "home position")),
    ("Spindle / Bearing Fault", ("spindle", "bearing", "drawbar", "taper", "belt", "runout", "over-current")),
    ("CNC Programming Error", ("program", "g-code", "gcode", "g41", "g83", "subroutine", "post-processor", "feedrate", "toolpath", "cam", "mirror-image", "m05")),
    ("Raw Material Defect", ("material", "casting", "porosity", "forging", "bar stock", "billet", "hardness", "hrc", "inclusion", "slag", "extrusion", "tube", "brass bar")),
    ("Measurement / Calibration Error", ("gauge", "gage", "micrometer", "cmm", "caliper", "calibration", "stylus", "roughness tester", "comparator", "height gauge")),
    ("Operator Procedure Deviation", ("operator", "interlock", "bypass", "skipped", "compressed air", "light curtain", "chuck key", "bare hands", "override", "handling")),
]

SUGGESTED_ACTIONS_BY_CATEGORY: dict[str, str] = {
    "Tool Wear / Tool Breakage": "Suggested: Inspect cutting tool condition, verify tool-life counter, and replace worn/broken tooling before resuming.",
    "Fixture / Clamping Issue": "Suggested: Inspect workholding clamps, hydraulic/pneumatic pressure, and locating surfaces before restart.",
    "Coolant System Failure": "Suggested: Inspect coolant pump, nozzles, filters, and concentration; clear blockages before machining.",
    "Incorrect Machine Setup / Offset": "Suggested: Verify work offsets (G54/G55), tool-length offsets, and first-off dimensional check with supervisor.",
    "Spindle / Bearing Fault": "Suggested: Have maintenance inspect spindle bearings, drawbar clamping force, and drive belt before restart.",
    "CNC Programming Error": "Suggested: Have CNC programmer review G-code/CAM toolpath and verify in single-block dry run.",
    "Raw Material Defect": "Suggested: Quarantine affected raw material batch and notify supplier quality / incoming inspection.",
    "Measurement / Calibration Error": "Suggested: Re-calibrate inspection gauge/CMM against master standard and re-inspect affected lot.",
    "Operator Procedure Deviation": "Suggested: Conduct safety/procedure review with line lead and verify interlocks and first-piece sign-off.",
    "Uncertain": "Suggested: Hold affected parts and route to quality supervisor for shop-floor investigation.",
}


class GeminiExtractionError(ValueError):
    pass


def _strip_fences_and_parse(raw_str: str) -> Any:
    cleaned = raw_str.strip()
    if not cleaned:
        raise GeminiExtractionError("Empty JSON string in Gemini output.")
    fence_match = re.match(r"^```(?:json)?\s*(.*?)\s*```$", cleaned, flags=re.DOTALL | re.IGNORECASE)
    if fence_match:
        cleaned = fence_match.group(1).strip()
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise GeminiExtractionError(f"Malformed JSON in Gemini output: {exc}") from exc


def _extract_from_candidates(candidates: Any) -> list[dict[str, Any]]:
    if not isinstance(candidates, list) or len(candidates) == 0:
        raise GeminiExtractionError("Gemini 'candidates' must be a non-empty list.")
    first = candidates[0]
    if not isinstance(first, dict):
        raise GeminiExtractionError("Gemini 'candidates[0]' must be an object.")
    content = first.get("content")
    parts = content.get("parts") if isinstance(content, dict) else None
    if not isinstance(parts, list) or len(parts) == 0 or not isinstance(parts[0], dict):
        raise GeminiExtractionError("Gemini 'candidates[0].content.parts[0]' is missing.")
    text = parts[0].get("text")
    if not isinstance(text, str) or not text.strip():
        raise GeminiExtractionError("Gemini 'candidates[0].content.parts[0].text' is missing or empty.")

    inner = _strip_fences_and_parse(text)
    if isinstance(inner, dict):
        ext_list = inner.get("extractions")
        if not isinstance(ext_list, list) or len(ext_list) == 0:
            raise GeminiExtractionError("Parsed Gemini text JSON must contain a non-empty 'extractions' array.")
        return ext_list
    if isinstance(inner, list) and len(inner) > 0:
        return inner
    raise GeminiExtractionError("Parsed Gemini text JSON must contain an 'extractions' array.")


def parse_gemini_extractions(
    gemini_output: str | dict[str, Any] | list[Any] | None,
    extractions: list[dict[str, Any]] | None,
) -> list[dict[str, Any]]:
    """Parse raw Gemini output (candidates JSON, markdown fences, or direct JSON) into an extractions list."""
    if extractions is not None:
        if not isinstance(extractions, list) or len(extractions) == 0:
            raise GeminiExtractionError("Field 'extractions' must be a non-empty list.")
        return extractions

    if gemini_output is None:
        raise GeminiExtractionError("Missing 'gemini_output' or 'extractions' in callback.")

    parsed: Any = gemini_output
    if isinstance(gemini_output, str):
        parsed = _strip_fences_and_parse(gemini_output)

    if isinstance(parsed, dict):
        if "candidates" in parsed:
            return _extract_from_candidates(parsed["candidates"])
        ext_list = parsed.get("extractions")
        if not isinstance(ext_list, list) or len(ext_list) == 0:
            raise GeminiExtractionError("Parsed 'gemini_output' JSON must contain a non-empty 'extractions' array.")
        return ext_list

    if isinstance(parsed, list) and len(parsed) > 0:
        if isinstance(parsed[0], dict) and "content" in parsed[0]:
            return _extract_from_candidates(parsed)
        return parsed

    raise GeminiExtractionError("Unsupported 'gemini_output' structure; expected 'candidates' or 'extractions'.")


def _classify_from_extraction(ext: dict[str, Any]) -> tuple[str, str, str]:
    """
    Deterministically classify an extracted complaint without fabricating causes.
    Returns (root_cause_category, classification_status, confidence).
    """
    possible_cause = ext.get("possible_root_cause") or ext.get("potential_root_cause")
    if not possible_cause or not str(possible_cause).strip():
        return "Uncertain", "Uncertain", "0.25"

    text_to_match = " ".join([
        str(possible_cause),
        " ".join(str(e) for e in (ext.get("supporting_evidence") or [])),
    ]).lower()

    matches: list[str] = []
    for category, keywords in CATEGORY_RULES:
        if any(kw in text_to_match for kw in keywords):
            matches.append(category)

    if len(matches) == 1:
        return matches[0], "Classified", "0.88"
    if len(matches) > 1:
        # Prioritize possible_root_cause alone to avoid ambiguity
        cause_only = str(possible_cause).lower()
        narrow = [cat for cat, kws in CATEGORY_RULES if any(kw in cause_only for kw in kws)]
        if len(narrow) == 1:
            return narrow[0], "Classified", "0.82"
        return "Uncertain", "Uncertain", "0.35"

    return "Uncertain", "Uncertain", "0.30"


def transform_extractions_to_results(
    extractions: list[dict[str, Any]],
    expected_batch: list[dict[str, Any]],
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """
    Validate extractions against expected_batch complaint IDs and generate
    classified_records and 14-field incident_reports.
    """
    expected_by_id = {str(r.get("complaint_id", "")).strip(): r for r in expected_batch}
    classified_records: list[dict[str, Any]] = []
    incident_reports: list[dict[str, Any]] = []

    for ext in extractions:
        if not isinstance(ext, dict):
            raise GeminiExtractionError("Each item in 'extractions' must be a JSON object.")

        cid = str(ext.get("complaint_id", "")).strip()
        if not cid or cid not in expected_by_id:
            raise GeminiExtractionError(
                f"Extraction complaint_id '{cid}' does not match expected batch IDs: {list(expected_by_id.keys())}"
            )

        src = expected_by_id[cid]
        where = ext.get("where") if isinstance(ext.get("where"), dict) else {}
        plant = where.get("plant") or ext.get("plant") or src.get("plant") or ""
        machine = ext.get("machine") or where.get("machine_location") or where.get("machine") or "Not specified"
        component = ext.get("component")
        complaint_date = src.get("complaint_date") or ext.get("when") or ""

        raw_evidence = ext.get("supporting_evidence") or []
        if isinstance(raw_evidence, list):
            evidence_str = "; ".join(str(x) for x in raw_evidence if x) or "None extracted"
        else:
            evidence_str = str(raw_evidence)

        category, cls_status, confidence = _classify_from_extraction(ext)
        severity = str(ext.get("severity") or "Medium").strip()
        if severity not in ("Critical", "High", "Medium", "Low"):
            severity = "Medium"

        is_safety = bool(ext.get("safety_concern", False))
        safety_flag_str = "1" if is_safety else "0"

        missing = ext.get("missing_fields") or ext.get("missing_information") or []
        missing_str = ", ".join(str(m) for m in missing) if isinstance(missing, list) else str(missing)

        observed = ext.get("what") or ext.get("observed_problem") or src.get("description") or "Not specified"
        potential_cause = (
            ext.get("possible_root_cause")
            or ext.get("potential_root_cause")
            or "Not determinable from complaint text"
        )

        classified_records.append({
            "complaint_id": cid,
            "complaint_date": complaint_date,
            "plant": plant,
            "description": src.get("description", ""),
            "root_cause_category": category,
            "classification_status": cls_status,
            "supporting_evidence": evidence_str,
            "severity": severity,
            "safety_concern": safety_flag_str,
            "confidence": confidence,
            "extracted_facts": ext,
        })

        incident_reports.append({
            "complaint_id": cid,
            "complaint_date": complaint_date,
            "plant": plant,
            "machine": machine,
            "component": component or "Not specified",
            "observed_problem": observed,
            "description": src.get("description", ""),
            "root_cause_category": category,
            "classification_status": cls_status,
            "supporting_evidence": evidence_str,
            "potential_root_cause": potential_cause,
            "severity": severity,
            "safety_concern": safety_flag_str,
            "confidence": confidence,
            "missing_information": missing_str or "None",
            "verification_status": "Pending Human Verification",
            "human_review_status": "Safety Review Required" if is_safety else "Pending Review",
            "incident_summary": f"{observed} ({plant}, {machine}).",
            "suggested_corrective_actions": SUGGESTED_ACTIONS_BY_CATEGORY.get(
                category, SUGGESTED_ACTIONS_BY_CATEGORY["Uncertain"]
            ),
        })

    return classified_records, incident_reports
