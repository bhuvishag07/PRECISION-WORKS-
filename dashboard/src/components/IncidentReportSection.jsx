import { useState } from 'react';
import { INCIDENT_REPORTS_DISPLAYED, INCIDENT_REPORT_GAPS } from '../data/caseStudyData';

export default function IncidentReportSection() {
  const [selectedId, setSelectedId] = useState(INCIDENT_REPORTS_DISPLAYED[0].complaintId);

  const activeReport =
    INCIDENT_REPORTS_DISPLAYED.find((r) => r.complaintId === selectedId) ||
    INCIDENT_REPORTS_DISPLAYED[0];

  return (
    <div>
      <div className="section-header">
        <h2 className="section-title">Incident Report</h2>
        <p className="section-desc">
          Structured incident-report drafts from the recorded supervisor review (
          <span className="mono">Validation Evidence.docx</span> &amp;{' '}
          <span className="mono">Prompt Library.docx</span>).
        </p>
      </div>

      <div className="notice">
        <strong>Human-in-the-loop rule:</strong> All corrective actions are AI-generated drafts
        labelled <em>&ldquo;Suggested&rdquo;</em> and none have been implemented. Select any of the
        10 displayed records below to inspect its recorded fields.
      </div>

      <div className="grid-2">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h3 className="card-title" style={{ margin: 0 }}>
              Selected Incident Report: <span className="mono">{activeReport.complaintId}</span>
            </h3>
            <span
              className={
                activeReport.severity === 'Critical' ? 'badge badge-danger' : 'badge badge-warn'
              }
            >
              {activeReport.severity}
            </span>
          </div>

          <div className="detail-grid" style={{ marginBottom: 14 }}>
            <div className="detail-label">Complaint ID</div>
            <div className="mono">{activeReport.complaintId}</div>

            <div className="detail-label">Date</div>
            <div className="mono">{activeReport.date}</div>

            <div className="detail-label">Plant</div>
            <div>{activeReport.plant}</div>

            <div className="detail-label">Identified Cause</div>
            <div>
              <strong>{activeReport.category}</strong>
            </div>

            <div className="detail-label">Possible Root Cause (AI Draft)</div>
            <div>{activeReport.possibleRootCause}</div>

            <div className="detail-label">Supporting Evidence</div>
            <div>
              {activeReport.supportingEvidence ? (
                activeReport.supportingEvidence
              ) : (
                <span style={{ color: 'var(--text-muted)' }}>
                  Not recorded in the supervisor-review summary table
                </span>
              )}
            </div>

            <div className="detail-label">Safety Flag</div>
            <div>
              <span className="badge badge-danger">Safety: YES</span>
            </div>

            <div className="detail-label">Recommended Review</div>
            <div>{activeReport.reviewStatus}</div>
          </div>

          <div>
            <strong style={{ fontSize: '0.85rem', display: 'block', marginBottom: 6 }}>
              Suggested Corrective Actions
            </strong>
            {activeReport.suggestedActions ? (
              <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                {activeReport.suggestedActions.map((act) => (
                  <li key={act} style={{ marginBottom: 6 }}>
                    {act}
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Individual suggested action items were not recorded in the summary table for{' '}
                <span className="mono">{activeReport.complaintId}</span>. Select{' '}
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ marginLeft: 4 }}
                  onClick={() => setSelectedId('PW-C-0007')}
                >
                  PW-C-0007 (Full Example)
                </button>{' '}
                to view the complete recorded incident-report draft.
              </p>
            )}
          </div>
        </div>

        <div className="card">
          <h3 className="card-title">10 Displayed Supervisor-Review Reports</h3>
          <p className="card-subtitle">
            Click a record to inspect it. (PW-C-0007 is the full presentation example from the
            Prompt Library.)
          </p>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Complaint ID</th>
                  <th>Category</th>
                  <th>Severity</th>
                </tr>
              </thead>
              <tbody>
                {INCIDENT_REPORTS_DISPLAYED.map((r) => (
                  <tr
                    key={r.complaintId}
                    className={`clickable-row ${
                      r.complaintId === activeReport.complaintId ? 'row-top3' : ''
                    }`}
                    onClick={() => setSelectedId(r.complaintId)}
                  >
                    <td className="mono">
                      <strong>{r.complaintId}</strong>
                      {r.isDetailedExample && (
                        <span className="badge badge-blue" style={{ marginLeft: 6 }}>
                          Full Example
                        </span>
                      )}
                    </td>
                    <td>{r.category}</td>
                    <td>
                      <span
                        className={
                          r.severity === 'Critical' ? 'badge badge-danger' : 'badge badge-warn'
                        }
                      >
                        {r.severity}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">Recorded Incident-Report Workflow Gaps</h3>
        <p className="card-subtitle">
          Documented audit findings from the 20-record supervisor review and 25 safety-flagged
          records.
        </p>
        <div className="grid-2" style={{ fontSize: '0.86rem' }}>
          <div>
            <strong>10 records marked &ldquo;No AI report submitted&rdquo;:</strong>
            <p className="mono" style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              {INCIDENT_REPORT_GAPS.noAiReportIds.join(', ')}
            </p>
          </div>
          <div>
            <strong>5 safety-flagged records outside the 20-record review:</strong>
            <p className="mono" style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              {INCIDENT_REPORT_GAPS.outsideReviewSafetyIds.join(', ')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
