export const PROJECT_META = {
  title: 'PrecisionWorks – Incident and Complaint Root-Cause Summariser',
  subtitle: 'AI & Prompt Engineering Case Study 131',
  student: 'Bhuvisha Gohil',
  rollNumber: '150096725190',
  university: 'ITM Skills University',
  datasetScope: '100 synthetic machining complaints (PW-C-0001 to PW-C-0100)',
  runId: 'RUN-20261208-142417',
  plants: [
    { name: 'Pune Plant 1 - Chakan', count: 31 },
    { name: 'Pune Plant 2 - Bhosari', count: 37 },
    { name: 'Pune Plant 3 - Talegaon', count: 32 },
  ],
};

export const ROOT_CAUSE_DATA = [
  { rank: 1, cause: 'Tool Wear / Tool Breakage', count: 22, groundTruthCount: 22, isTopThree: true },
  { rank: 2, cause: 'Fixture / Clamping Issue', count: 17, groundTruthCount: 17, isTopThree: true },
  { rank: 3, cause: 'Coolant System Failure', count: 14, groundTruthCount: 14, isTopThree: true },
  { rank: 4, cause: 'Incorrect Machine Setup / Offset', count: 11, groundTruthCount: 11, isTopThree: false },
  { rank: 5, cause: 'Spindle / Bearing Fault', count: 9, groundTruthCount: 9, isTopThree: false },
  { rank: 6, cause: 'CNC Programming Error', count: 7, groundTruthCount: 7, isTopThree: false },
  { rank: 7, cause: 'Raw Material Defect', count: 7, groundTruthCount: 8, isTopThree: false },
  { rank: 8, cause: 'Measurement / Calibration Error', count: 6, groundTruthCount: 6, isTopThree: false },
  { rank: 9, cause: 'Uncertain', count: 4, groundTruthCount: 3, isTopThree: false },
  { rank: 10, cause: 'Operator Procedure Deviation', count: 3, groundTruthCount: 3, isTopThree: false },
];

export const WORKFLOW_STAGES = [
  {
    stage: 1,
    title: 'Synthetic Complaint Notes',
    tool: 'Input Dataset (PW-C-0001 to PW-C-0100)',
    description:
      '100 synthetic machining complaints across Chakan (31), Bhosari (37), and Talegaon (32) plants.',
  },
  {
    stage: 2,
    title: 'Extract Details & Possible Causes',
    tool: 'ChatGPT Free (Manual) · EXT-v2.0 & CLS-v2.0',
    description:
      'Extract who, what, when, where, severity, safety concern, and verbatim evidence; classify into 10 standardised root-cause categories.',
  },
  {
    stage: 3,
    title: 'Group, Count & Pivot-Table Verify',
    tool: 'CNT-v1.2 · Python & Excel PivotTable',
    description:
      'Group and count each root-cause category, then verify counts independently using an Excel PivotTable and COUNTIF formulas (0 difference).',
  },
  {
    stage: 4,
    title: 'Structured Incident Report & Review',
    tool: 'RPT-v2.0 · n8n Cloud Human Review',
    description:
      'Generate structured incident-report drafts with "Suggested:" actions for quality supervisor and safety reviewer sign-off.',
  },
];

export const PROMPT_LIBRARY = [
  {
    id: 'EXT-v2.0',
    name: 'Manufacturing Complaint Extraction',
    stage: 'Stage 2 — Complaint Extraction',
    provenance: 'Recovered from saved batch prompt template',
    platform: 'ChatGPT Free (manual interaction, no API)',
    promptText: `ROLE
You are a senior manufacturing quality and safety analyst for PrecisionWorks. You read machining complaints and extract facts precisely.

CONTEXT
PrecisionWorks is a manufacturer in Pune, Maharashtra with three plants and about 400 complaints per month. All complaint records here are synthetic. Your output is an AI suggestion that a human supervisor will review. It is never a final decision.

TASK
For EACH complaint in the INPUT section, extract:
- Who reported it or was affected (role only).
- What happened.
- When.
- Where (plant and machine).
- The possible root cause.
- Severity.
- Any safety concern.
- Verbatim supporting evidence.

CONSTRAINTS
- Use only facts stated in each complaint. Do not invent missing facts. Use null for any unavailable field.
- Do not assume a root cause without supporting evidence. If the text does not state or clearly indicate a cause, set possible_root_cause to null.
- Do not change any complaint ID. Copy each ID exactly as given. Do not skip, merge or add complaints.
- supporting_evidence must contain short verbatim quotes copied exactly from that complaint description. Never paraphrase inside a quote.
- Never output personal names or personal identifiers. Report roles only (setter, shift supervisor, quality inspector).
- Severity scale: Critical = injury, fire or imminent danger to people. High = machine damage, collision, near miss or a whole batch scrapped. Medium = several parts rejected or rework needed. Low = minor, cosmetic or impact not described. If unclear, choose the lower level and explain in severity_reason.
- safety_concern is true only when the text mentions a risk to people: injury, near miss, ejected fragments, smoke, fire, burning smell, bypassed guard or interlock, emergency stop, sharp edges reaching people, or similar.
- Do not present suggestions as confirmed findings.

EXPECTED OUTPUT FORMAT
Return ONLY one JSON array. Every object must follow this output contract: complaint_id, who, what, when, where, possible_root_cause, severity, severity_reason, safety_concern, safety_details, supporting_evidence, missing_fields.`,
    sampleInput:
      'Complaint ID: EX-001 | Date: 2026-08-02 | Plant: Pune Plant 1 - Chakan | Description: Setter reported: Coolant flow weak on VMC-02 around 15:10; gear blank showed heat discoloration. Nozzle found blocked with swarf.',
    sampleRecordedOutput: `{
  "complaint_id": "EX-001",
  "who": "Setter (reporter)",
  "what": "Weak coolant flow caused heat discoloration on gear blank",
  "when": "2026-08-02, around 15:10",
  "where": {
    "plant": "Pune Plant 1 - Chakan",
    "machine_location": "VMC-02"
  },
  "possible_root_cause": "Blocked coolant nozzle (swarf)",
  "severity": "Medium",
  "severity_reason": "Parts affected; no risk to people stated",
  "safety_concern": false,
  "safety_details": null,
  "supporting_evidence": [
    "Coolant flow weak on VMC-02",
    "Nozzle found blocked with swarf"
  ],
  "missing_fields": []
}`,
  },
  {
    id: 'CLS-v2.0',
    name: 'CNC Manufacturing Root-Cause Classification',
    stage: 'Stage 2 — Root-Cause Classification',
    provenance: 'Recovered from saved batch prompt template',
    platform: 'ChatGPT Free (manual interaction, no API)',
    promptText: `ROLE
You are a root-cause analyst specialised in CNC machining failure modes at PrecisionWorks.

CONTEXT
Quality and safety teams need complaints grouped under consistent cause categories so recurring causes can be counted. Counts are verified independently with Python and an Excel pivot table, so every classification must be traceable to evidence in the original text. A supervisor reviews all results.

TASK
For EACH complaint in the INPUT section, use the original text and the extracted facts to separate the symptom from the possible root cause and assign exactly one cause category.

ALLOWED CATEGORIES
1. Tool Wear / Tool Breakage
2. Fixture / Clamping Issue
3. Coolant System Failure
4. Incorrect Machine Setup / Offset
5. Spindle / Bearing Fault
6. Raw Material Defect
7. CNC Programming Error
8. Measurement / Calibration Error
9. Operator Procedure Deviation
10. Uncertain

CONSTRAINTS
- root_cause_category must be exactly one of the allowed categories.
- Classify the root cause, not the symptom. Poor surface finish, rejected parts or dimension drift are symptoms; a worn insert or a loose clamp is a root cause.
- If the text gives no evidence for a cause, or two categories are equally likely, use Uncertain. Do not force a complaint into a known category.
- evidence_quote must be a verbatim substring of that complaint description. Use null only when the category is Uncertain.
- root_cause_statement must start with "Possible cause:".
- confidence must be a number between 0 and 1.

EXPECTED OUTPUT FORMAT
Return ONLY one JSON array. Each object must contain: complaint_id, symptom, root_cause_category, root_cause_statement, evidence_quote, confidence, classification_status, reasoning_note.`,
    sampleInput:
      'PW-C-0001 (from Prompt Library recorded sample output — raw complaint text not supplied in workbook; symptom: Heat discoloration and tool overheating; quote: "Nozzle found blocked with swarf").',
    sampleRecordedOutput: `{
  "complaint_id": "PW-C-0001",
  "symptom": "Heat discoloration and tool overheating",
  "root_cause_category": "Coolant System Failure",
  "root_cause_statement": "Possible cause: coolant nozzle blocked with swarf, restricting coolant flow",
  "evidence_quote": "Nozzle found blocked with swarf",
  "confidence": 0.98,
  "classification_status": "Classified",
  "reasoning_note": "The blocked nozzle directly supports restricted coolant flow."
}`,
  },
  {
    id: 'RPT-v2.0',
    name: 'PrecisionWorks Incident Report Generator',
    stage: 'Stage 4 — Incident Report Generation',
    provenance: 'Reconstructed from recorded workflow and output contract',
    platform: 'ChatGPT Free (manual interaction, no API)',
    promptText: `ROLE
You are a manufacturing quality and safety analyst preparing draft incident reports for human review at PrecisionWorks.

CONTEXT
PrecisionWorks operates three manufacturing plants in Pune. All supplied complaints are synthetic. Reports are AI-generated drafts only. Corrective actions are suggestions and have not been carried out.

TASK
For every complaint in INPUT, generate one report using only the original complaint and supplied extracted/classified facts. Do not merge, omit or invent complaints.

CONSTRAINTS
- Preserve complaint_id exactly.
- Do not invent facts, dates, machine details, causes or completed actions.
- Qualify root causes as possible.
- supporting_evidence must be verbatim source quotations.
- Do not include personal names or identifiers.
- Every corrective action starts with "Suggested:" and remains unimplemented.
- Flag safety-related cases for additional human review.
- Use null when unsupported. Flag date conflicts in confidence_note.

OUTPUT CONTRACT
Each report must contain: complaint_id, incident_summary, possible_root_cause, supporting_evidence, severity, safety_concerns, suggested_corrective_actions, requires_safety_review, confidence_note.`,
    sampleInput:
      'PW-C-0007 | 2026-09-12 | Pune Plant 2 - Bhosari | Coolant System Failure | Critical | Safety: YES',
    sampleRecordedOutput: `PW-C-0007 | 2026-09-12 | Pune Plant 2 - Bhosari | Coolant System Failure | Critical | Safety: YES
Possible root cause: Coolant pump stopped, interrupting coolant delivery; underlying pump fault not specified.
Suggested actions:
- Suggested: Have maintenance inspect the coolant pump and coolant delivery system before restarting the machine.
- Suggested: Investigate the source of smoke and assess the cutting zone for potential hazards.
- Suggested: Review the emergency-stop response and document the supervisor's safety clearance before restart.`,
  },
];

export const INCIDENT_REPORTS_DISPLAYED = [
  {
    complaintId: 'PW-C-0007',
    date: '2026-09-12',
    plant: 'Pune Plant 2 - Bhosari',
    category: 'Coolant System Failure',
    severity: 'Critical',
    safetyFlag: true,
    possibleRootCause:
      'Coolant pump stopped, interrupting coolant delivery; underlying pump fault not specified.',
    supportingEvidence: '"Coolant pump" (saved CLS-v2.0 evidence quote)',
    suggestedActions: [
      'Suggested: Have maintenance inspect the coolant pump and coolant delivery system before restarting the machine.',
      'Suggested: Investigate the source of smoke and assess the cutting zone for potential hazards.',
      "Suggested: Review the emergency-stop response and document the supervisor's safety clearance before restart.",
    ],
    reviewStatus: 'AI draft displayed for human supervisor & safety review (not implemented)',
    isDetailedExample: true,
  },
  {
    complaintId: 'PW-C-0008',
    date: '2026-11-15',
    plant: 'Pune Plant 1 - Chakan',
    category: 'Tool Wear / Tool Breakage',
    severity: 'High',
    safetyFlag: true,
    possibleRootCause: 'End mill was used beyond recommended hours and broke.',
    supportingEvidence: '"Tool was in use beyond recommended hours" (saved CLS-v2.0 evidence quote)',
    suggestedActions: null,
    reviewStatus: 'AI suggestion displayed in supervisor review (full action list not recorded in summary table)',
  },
  {
    complaintId: 'PW-C-0028',
    date: '2026-09-09',
    plant: 'Pune Plant 3 - Talegaon',
    category: 'Tool Wear / Tool Breakage',
    severity: 'High',
    safetyFlag: true,
    possibleRootCause: 'End mill was used beyond recommended hours and broke.',
    supportingEvidence: null,
    suggestedActions: null,
    reviewStatus: 'AI suggestion displayed in supervisor review (full action list not recorded in summary table)',
  },
  {
    complaintId: 'PW-C-0033',
    date: '2026-11-20',
    plant: 'Pune Plant 3 - Talegaon',
    category: 'Fixture / Clamping Issue',
    severity: 'High',
    safetyFlag: true,
    possibleRootCause: 'Loss of fixture holding force; specific mechanical reason not stated.',
    supportingEvidence: '"came loose from the fixture" (saved CLS-v2.0 evidence quote)',
    suggestedActions: null,
    reviewStatus: 'AI suggestion displayed in supervisor review (full action list not recorded in summary table)',
  },
  {
    complaintId: 'PW-C-0037',
    date: '2026-09-30',
    plant: 'Pune Plant 1 - Chakan',
    category: 'Fixture / Clamping Issue',
    severity: 'High',
    safetyFlag: true,
    possibleRootCause: 'Loss of fixture holding force; specific mechanical reason not stated.',
    supportingEvidence: null,
    suggestedActions: null,
    reviewStatus: 'AI suggestion displayed in supervisor review (full action list not recorded in summary table)',
  },
  {
    complaintId: 'PW-C-0046',
    date: '2026-09-05',
    plant: 'Pune Plant 3 - Talegaon',
    category: 'Fixture / Clamping Issue',
    severity: 'High',
    safetyFlag: true,
    possibleRootCause: 'Loss of fixture holding force; specific mechanical reason not stated.',
    supportingEvidence: null,
    suggestedActions: null,
    reviewStatus: 'AI suggestion displayed in supervisor review (full action list not recorded in summary table)',
  },
  {
    complaintId: 'PW-C-0048',
    date: '2026-10-23',
    plant: 'Pune Plant 3 - Talegaon',
    category: 'Fixture / Clamping Issue',
    severity: 'High',
    safetyFlag: true,
    possibleRootCause: 'Loss of fixture holding force; specific mechanical reason not stated.',
    supportingEvidence: null,
    suggestedActions: null,
    reviewStatus: 'AI suggestion displayed in supervisor review (full action list not recorded in summary table)',
  },
  {
    complaintId: 'PW-C-0052',
    date: '2026-10-11',
    plant: 'Pune Plant 3 - Talegaon',
    category: 'Tool Wear / Tool Breakage',
    severity: 'High',
    safetyFlag: true,
    possibleRootCause: 'End mill was used beyond recommended hours and broke.',
    supportingEvidence: null,
    suggestedActions: null,
    reviewStatus: 'AI suggestion displayed in supervisor review (full action list not recorded in summary table)',
  },
  {
    complaintId: 'PW-C-0054',
    date: '2026-11-06',
    plant: 'Pune Plant 2 - Bhosari',
    category: 'Fixture / Clamping Issue',
    severity: 'High',
    safetyFlag: true,
    possibleRootCause: 'Loss of fixture holding force; specific mechanical reason not stated.',
    supportingEvidence: null,
    suggestedActions: null,
    reviewStatus: 'AI suggestion displayed in supervisor review (full action list not recorded in summary table)',
  },
  {
    complaintId: 'PW-C-0057',
    date: '2026-11-03',
    plant: 'Pune Plant 2 - Bhosari',
    category: 'Fixture / Clamping Issue',
    severity: 'High',
    safetyFlag: true,
    possibleRootCause: 'Loss of fixture holding force; specific mechanical reason not stated.',
    supportingEvidence: null,
    suggestedActions: null,
    reviewStatus: 'AI suggestion displayed in supervisor review (full action list not recorded in summary table)',
  },
];

export const INCIDENT_REPORT_GAPS = {
  noAiReportIds: [
    'PW-C-0061',
    'PW-C-0065',
    'PW-C-0068',
    'PW-C-0069',
    'PW-C-0074',
    'PW-C-0079',
    'PW-C-0081',
    'PW-C-0083',
    'PW-C-0096',
    'PW-C-0025',
  ],
  outsideReviewSafetyIds: ['PW-C-0034', 'PW-C-0041', 'PW-C-0059', 'PW-C-0064', 'PW-C-0094'],
};

export const VALIDATION_RESULTS = {
  thirtyCaseEvaluation: {
    total: 30,
    correct: 24,
    partlyCorrect: 6,
    wrong: 0,
    unverifiable: 0,
    note: 'Draft evaluation scores for saved ChatGPT Free output (CLS-v2.0); require human confirmation.',
    partlyCorrectIds: ['PW-C-0005', 'PW-C-0007', 'PW-C-0015', 'PW-C-0041', 'PW-C-0059', 'PW-C-0064'],
  },
  groundTruthAgreement: {
    matched: 99,
    total: 100,
    percentage: '99%',
    mismatch: {
      complaintId: 'PW-C-0015',
      aiCategory: 'Uncertain',
      groundTruthCategory: 'Raw Material Defect',
      symptom: 'Porosity in casting',
      confidence: 0.25,
    },
  },
  uncertainCases: [
    { complaintId: 'PW-C-0015', symptom: 'Porosity in casting', groundTruth: 'Raw Material Defect', confidence: 0.25 },
    { complaintId: 'PW-C-0027', symptom: 'Quality complaint with insufficient defect or cause details', groundTruth: 'Uncertain', confidence: 0.25 },
    { complaintId: 'PW-C-0038', symptom: 'Parts rejected at final inspection', groundTruth: 'Uncertain', confidence: 0.25 },
    { complaintId: 'PW-C-0099', symptom: 'Quality complaint with insufficient defect or cause details', groundTruth: 'Uncertain', confidence: 0.25 },
  ],
  pivotCrossCheck: {
    totalRecords: 100,
    uniqueIds: 100,
    duplicateIds: 0,
    missingCategories: 0,
    pivotVsReportedDiff: 0,
    formulaVsReportedDiff: 0,
    summary:
      'Native Excel PivotTable and independent COUNTIF formula check reproduce all 10 category counts (total 100) with 0 difference.',
  },
  reliabilityStatus: {
    completed: false,
    recordedOutputs: 30,
    plannedTotalOutputs: 600,
    pendingOutputs: 570,
    note: 'A 10-run reliability experiment (30 complaints × 10 runs × 2 tools = 600 outputs) was designed, NOT completed. Only 1 historical ChatGPT run (30 outputs) is recorded; 570 outputs remain pending.',
  },
  evidenceQuality: {
    recordsWithQuote: 96,
    shortQuotesTwoWordsOrFewer: 12,
    shortQuoteBreakdown: '"Coolant pump" (5), "raw material" (4), "Spindle" (3)',
  },
};
