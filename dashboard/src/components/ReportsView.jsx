import { useMemo, useState } from 'react';
import { INCIDENT_REPORTS_DISPLAYED } from '../data/caseStudyData';

export default function ReportsView({ records, liveReports, activeJobId }) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [reviewOverrides, setReviewOverrides] = useState({});

  const reportList = useMemo(() => {
    if (liveReports && liveReports.length > 0) {
      return liveReports.map((r) => ({
        complaint_id: r.complaint_id,
        plant: r.plant || '—',
        complaint_date: r.complaint_date || '—',
        description: r.incident_summary || r.description || 'Not provided',
        machine_component: r.machine || r.component || 'Not specified in source note',
        observed_problem: r.observed_problem || r.symptom || r.incident_summary || 'Not specified',
        root_cause: r.root_cause_category || r.cause_category || 'Uncertain',
        classification_status: r.classification_status || 'Classified',
        supporting_evidence: r.supporting_evidence || r.evidence_quote || 'Not recorded',
        severity: r.severity || 'Medium',
        safety_concern: ['1', 'true', 'yes', true].includes(r.safety_concern),
        confidence: r.confidence || '—',
        missing_information: r.missing_information || 'None logged',
        verification_status: r.verification_status || 'Pending Human Verification',
        suggested_action: r.suggested_corrective_actions || 'Suggested: Supervisor review required.',
        ai_summary: r.incident_summary || r.root_cause_statement || 'AI-generated draft',
        human_review_status:
          reviewOverrides[r.complaint_id] || r.human_review_status || 'Pending Human Review',
      }));
    }

    const detailedMap = new Map(
      INCIDENT_REPORTS_DISPLAYED.map((d) => [d.complaintId, d])
    );

    return records.map((r) => {
      const detailed = detailedMap.get(r.complaint_id);
      return {
        complaint_id: r.complaint_id,
        plant: r.plant,
        complaint_date: r.complaint_date,
        description:
          r.ai_symptom_summary ||
          r.description ||
          'Raw complaint description not supplied in saved workbook',
        machine_component: 'Not specified in saved summary workbook',
        observed_problem: r.ai_symptom_summary || 'See source complaint',
        root_cause: r.cause_category,
        classification_status: r.classification_status || 'Classified',
        supporting_evidence:
          detailed?.supportingEvidence ||
          (r.evidence_verified === '1'
            ? 'Evidence verified flag = 1 in workbook'
            : 'Not recorded'),
        severity: r.severity || 'Medium',
        safety_concern: r.safety_concern === '1',
        confidence: r.confidence || '—',
        missing_information: r.ai_symptom_summary ? 'Raw description not in workbook' : 'Raw description & machine ID',
        verification_status: r.evidence_verified === '1' ? 'Count Verified (Human Review Pending)' : 'Pending',
        suggested_action: detailed?.suggestedActions
          ? detailed.suggestedActions.join(' | ')
          : detailed?.possibleRootCause
            ? `Suggested: Review "${detailed.possibleRootCause}" (action list not recorded in summary table)`
            : 'Suggested: Pending supervisor review',
        ai_summary:
          detailed?.possibleRootCause ||
          `Classified as ${r.cause_category} (confidence ${r.confidence})`,
        human_review_status:
          reviewOverrides[r.complaint_id] ||
          (detailed ? 'AI Draft Displayed (Not Implemented)' : 'Pending Human Review'),
      };
    });
  }, [records, liveReports, reviewOverrides]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return reportList;
    return reportList.filter(
      (r) =>
        r.complaint_id.toLowerCase().includes(q) ||
        r.plant.toLowerCase().includes(q) ||
        r.root_cause.toLowerCase().includes(q)
    );
  }, [reportList, search]);

  const activeReport =
    filtered.find((r) => r.complaint_id === selectedId) || filtered[0] || null;

  const handleReviewChange = async (complaintId, newStatus) => {
    setReviewOverrides((prev) => ({ ...prev, [complaintId]: newStatus }));
    try {
      await fetch(`/api/reports/${complaintId}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_id: activeJobId || null, review_status: newStatus }),
      });
    } catch {
      // Local state still reflects supervisor decision if backend is offline
    }
  };

  const handleDownloadCsv = () => {
    if (activeJobId) {
      window.open(`/api/export/csv/${activeJobId}`, '_blank');
      return;
    }
    const headers = [
      'complaint_id',
      'plant',
      'complaint_date',
      'root_cause',
      'severity',
      'supporting_evidence',
      'ai_summary',
      'suggested_action',
      'human_review_status',
    ];
    const rows = filtered.map((r) =>
      headers.map((h) => `"${String(r[h] || '').replace(/"/g, '""')}"`).join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'precisionworks_incident_reports.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Incident Reports</h2>
          <p className="page-subtitle">
            Structured incident reports separating AI-suggested drafts from supervisor-approved
            decisions.
          </p>
        </div>

        <div className="no-print" style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn" onClick={handleDownloadCsv}>
            Export CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            Print / Save PDF
          </button>
        </div>
      </div>

      <div className="banner">
        <strong>Governance Rule:</strong> AI-generated summaries and corrective actions are{' '}
        <em>suggestions only</em>. Supervisors must review and explicitly approve before any action
        is marked as supervisor-approved.
      </div>

      <div className="grid-2">
        <div className="editorial-card">
          <div style={{ marginBottom: 12 }}>
            <input
              type="text"
              className="input"
              style={{ width: '100%' }}
              placeholder="Search reports by Complaint ID, plant, or root cause..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="table-wrap" style={{ maxHeight: 540, overflowY: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Root Cause</th>
                  <th>Severity</th>
                  <th>Human Review</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr
                    key={r.complaint_id}
                    className={`clickable-row ${
                      activeReport?.complaint_id === r.complaint_id ? 'selected-row' : ''
                    }`}
                    onClick={() => setSelectedId(r.complaint_id)}
                  >
                    <td className="mono">
                      <strong>{r.complaint_id}</strong>
                    </td>
                    <td>{r.root_cause}</td>
                    <td>
                      <span
                        className={
                          r.severity === 'Critical'
                            ? 'badge badge-danger'
                            : r.severity === 'High'
                              ? 'badge badge-warn'
                              : 'badge badge-neutral'
                        }
                      >
                        {r.severity}
                      </span>
                    </td>
                    <td>
                      <span
                        className={
                          r.human_review_status === 'Supervisor Approved'
                            ? 'badge badge-ok'
                            : 'badge badge-cherry'
                        }
                      >
                        {r.human_review_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="editorial-card editorial-card-rose">
          {activeReport ? (
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 14,
                }}
              >
                <h3 className="card-title mono" style={{ margin: 0 }}>
                  {activeReport.complaint_id}
                </h3>
                <div style={{ display: 'flex', gap: 6 }}>
                  {activeReport.safety_concern && (
                    <span className="badge badge-deep">Safety Flag</span>
                  )}
                  <span
                    className={
                      activeReport.severity === 'Critical'
                        ? 'badge badge-danger'
                        : activeReport.severity === 'High'
                          ? 'badge badge-warn'
                          : 'badge badge-neutral'
                    }
                  >
                    {activeReport.severity}
                  </span>
                </div>
              </div>

              <div className="detail-grid" style={{ marginBottom: 18 }}>
                <div className="detail-label">Plant</div>
                <div>{activeReport.plant}</div>

                <div className="detail-label">Date</div>
                <div className="mono">{activeReport.complaint_date}</div>

                <div className="detail-label">Machine / Component</div>
                <div>{activeReport.machine_component}</div>

                <div className="detail-label">Observed Problem</div>
                <div>{activeReport.observed_problem}</div>

                <div className="detail-label">Original Summary</div>
                <div>{activeReport.description}</div>

                <div className="detail-label">Root Cause &amp; Status</div>
                <div>
                  <strong>{activeReport.root_cause}</strong> ({activeReport.classification_status})
                </div>

                <div className="detail-label">Supporting Evidence</div>
                <div>{activeReport.supporting_evidence}</div>

                <div className="detail-label">Confidence</div>
                <div className="mono">{activeReport.confidence}</div>

                <div className="detail-label">Missing Information</div>
                <div>{activeReport.missing_information}</div>

                <div className="detail-label">Verification Status</div>
                <div>{activeReport.verification_status}</div>

                <div className="detail-label">AI-Generated Summary</div>
                <div>{activeReport.ai_summary}</div>

                <div className="detail-label">Suggested Action</div>
                <div style={{ color: 'var(--deep-cherry)', fontWeight: 500 }}>
                  {activeReport.suggested_action}
                </div>

                <div className="detail-label">Human Review Status</div>
                <div>
                  <span
                    className={
                      activeReport.human_review_status === 'Supervisor Approved'
                        ? 'badge badge-ok'
                        : 'badge badge-cherry'
                    }
                  >
                    {activeReport.human_review_status}
                  </span>
                </div>
              </div>

              <div
                className="no-print"
                style={{
                  paddingTop: 14,
                  borderTop: '1px solid var(--border-subtle)',
                  display: 'flex',
                  gap: 8,
                  flexWrap: 'wrap',
                  alignItems: 'center',
                }}
              >
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  Supervisor Decision:
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={() =>
                    handleReviewChange(activeReport.complaint_id, 'Supervisor Approved')
                  }
                >
                  Approve Report
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    handleReviewChange(activeReport.complaint_id, 'Needs Follow-up')
                  }
                >
                  Flag for Follow-up
                </button>
              </div>
            </div>
          ) : (
            <p>Select a report to view details.</p>
          )}
        </div>
      </div>
    </div>
  );
}
