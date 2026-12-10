import baselineData from '../data/complaints.json';
import { VALIDATION_RESULTS } from '../data/caseStudyData';
import {
  HALLUCINATION_ERROR_LOG,
  PRODUCTIVITY_FRAMEWORK,
  RESPONSIBLE_AI_CONTROLS,
} from '../data/caseStudyExtras';

export default function ValidationView({ analytics, isLiveResult, activeJobId }) {
  const {
    thirtyCaseEvaluation,
    pivotCrossCheck,
    reliabilityStatus,
  } = VALIDATION_RESULTS;

  const testCases = baselineData.testCases || [];

  const handleExportJson = (filename, data) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const reliabilityRuns = Array.from({ length: 10 }, (_, idx) => {
    const runNum = idx + 1;
    if (runNum === 1) {
      return {
        run: 'Run 1 (Historical)',
        input: '30-case fixed test set (PW-C-0001..0099)',
        schemaValid: 'Yes',
        factsPreserved: '24/30 full; 6/30 partly',
        consistent: 'Baseline run',
        errors: 'PW-C-0015 mismatch; 12 short quotes',
        status: 'Recorded',
      };
    }
    return {
      run: `Run ${runNum}`,
      input: '30-case fixed test set',
      schemaValid: 'Pending',
      factsPreserved: 'Pending',
      consistent: 'Pending',
      errors: '—',
      status: 'Not Executed',
    };
  });

  const pivotHref = activeJobId
    ? `/api/export/pivot-workbook?job_id=${activeJobId}`
    : '/api/export/pivot-workbook';

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Validation, Reliability &amp; Responsible AI</h2>
          <p className="page-subtitle">
            Deterministic counts, Pivot-ready Excel export, 30-case audit, 10-run reliability
            status, error log, productivity framework, and human-in-the-loop governance.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <a className="btn btn-primary" href={pivotHref} download>
            Download Pivot-Ready Excel (.xlsx)
          </a>
          <button
            type="button"
            className="btn"
            onClick={() => handleExportJson('precisionworks_30_case_audit.json', testCases)}
          >
            Export 30-Case Audit
          </button>
          <button
            type="button"
            className="btn"
            onClick={() =>
              handleExportJson('precisionworks_error_and_reliability_log.json', {
                reliabilityRuns,
                errorLog: HALLUCINATION_ERROR_LOG,
                productivity: PRODUCTIVITY_FRAMEWORK,
                responsibleAi: RESPONSIBLE_AI_CONTROLS,
              })
            }
          >
            Export Evidence JSON
          </button>
        </div>
      </div>

      <div className="banner banner-warn">
        <strong>Verification Principle:</strong> Matching category counts between Python and an
        Excel PivotTable confirm <em>arithmetic consistency only</em>. They never prove that an AI
        root-cause classification is independently correct—human supervisor verification is always
        required.
      </div>

      <div className="kpi-grid-4">
        <div className="metric-card">
          <div className="metric-label">Deterministic Count</div>
          <div className="metric-value">{analytics.total}</div>
          <div className="metric-note">
            {analytics.classified} Classified · {analytics.uncertain} Uncertain
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Discrepancies</div>
          <div className="metric-value">{analytics.discrepancies.length}</div>
          <div className="metric-note">AI vs supplied ground-truth label</div>
        </div>

        <div className="metric-card">
          <div className="metric-label">10-Run Reliability</div>
          <div className="metric-value">1 / 10</div>
          <div className="metric-note">Runs 2–10 pending (not fabricated)</div>
        </div>

        <div className="metric-card featured">
          <div className="metric-label">30-Case Baseline</div>
          <div className="metric-value">
            {thirtyCaseEvaluation.correct} / {thirtyCaseEvaluation.total}
          </div>
          <div className="metric-note">
            {thirtyCaseEvaluation.partlyCorrect} Partly Correct · {thirtyCaseEvaluation.wrong} Wrong
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="editorial-card">
          <h3 className="card-title">Uncertain Records ({analytics.uncertainRecords.length})</h3>
          <p className="card-subtitle">
            Complaints where the AI could not establish a root cause and flagged Uncertain.
          </p>
          <div className="table-wrap" style={{ maxHeight: 280, overflowY: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Complaint ID</th>
                  <th>Plant</th>
                  <th>Symptom / Note</th>
                  <th>Confidence</th>
                </tr>
              </thead>
              <tbody>
                {analytics.uncertainRecords.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ color: 'var(--text-muted)', textAlign: 'center' }}>
                      No uncertain records in the active dataset.
                    </td>
                  </tr>
                ) : (
                  analytics.uncertainRecords.map((u) => (
                    <tr key={u.complaint_id}>
                      <td className="mono">{u.complaint_id}</td>
                      <td>{u.plant}</td>
                      <td>{u.symptom}</td>
                      <td className="mono">{u.confidence || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="editorial-card">
          <h3 className="card-title">
            Hallucination &amp; Error Log ({HALLUCINATION_ERROR_LOG.length})
          </h3>
          <p className="card-subtitle">
            Recorded AI discrepancies, detection method, and corrective actions.
          </p>
          <div className="table-wrap" style={{ maxHeight: 280, overflowY: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Error ID</th>
                  <th>Complaint</th>
                  <th>Category</th>
                  <th>Retested</th>
                </tr>
              </thead>
              <tbody>
                {HALLUCINATION_ERROR_LOG.map((err) => (
                  <tr key={err.errorId}>
                    <td className="mono">{err.errorId}</td>
                    <td className="mono">{err.complaintId}</td>
                    <td>{err.category}</td>
                    <td>
                      <span className="badge badge-warn">{err.retested}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="editorial-card">
        <h3 className="card-title">Ten-Run Reliability Test Status (30-Case Fixed Input)</h3>
        <p className="card-subtitle">{reliabilityStatus.note}</p>
        <div className="table-wrap" style={{ maxHeight: 280, overflowY: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Run</th>
                <th>Schema Valid</th>
                <th>Facts Preserved</th>
                <th>Consistency</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {reliabilityRuns.map((r) => (
                <tr key={r.run}>
                  <td className="mono">{r.run}</td>
                  <td>{r.schemaValid}</td>
                  <td>{r.factsPreserved}</td>
                  <td>{r.consistent}</td>
                  <td>
                    <span
                      className={`badge ${r.status === 'Recorded' ? 'badge-ok' : 'badge-neutral'}`}
                    >
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid-2">
        <div className="editorial-card">
          <h3 className="card-title">Productivity &amp; Prompt Improvement Log</h3>
          <p className="card-subtitle">
            Measured values only; unmeasured timings are explicitly marked rather than invented.
          </p>
          <div className="table-wrap" style={{ marginBottom: 14 }}>
            <table>
              <thead>
                <tr>
                  <th>Metric</th>
                  <th>Before AI</th>
                  <th>After AI</th>
                </tr>
              </thead>
              <tbody>
                {PRODUCTIVITY_FRAMEWORK.baselineMetrics.map((m) => (
                  <tr key={m.metric}>
                    <td>
                      <strong>{m.metric}</strong>
                    </td>
                    <td>{m.beforeAi}</td>
                    <td>{m.afterAi}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {PRODUCTIVITY_FRAMEWORK.iterations.map((it) => (
            <div key={it.id} style={{ fontSize: '0.83rem', marginBottom: 8 }}>
              <span className="badge badge-cherry" style={{ marginRight: 6 }}>
                {it.id}
              </span>
              <strong>{it.variableChanged}:</strong> {it.after}
            </div>
          ))}
        </div>

        <div className="editorial-card editorial-card-rose">
          <h3 className="card-title">Responsible AI &amp; Human Oversight</h3>
          <p className="card-subtitle">
            Oversight Model: <strong>{RESPONSIBLE_AI_CONTROLS.oversightModel}</strong> —{' '}
            {RESPONSIBLE_AI_CONTROLS.justification}
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Control Area</th>
                  <th>Applied Safeguard</th>
                </tr>
              </thead>
              <tbody>
                {RESPONSIBLE_AI_CONTROLS.controls.map((c) => (
                  <tr key={c.area}>
                    <td>
                      <strong>{c.area}</strong>
                    </td>
                    <td>{c.control}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="editorial-card">
        <h3 className="card-title">Baseline PivotTable Cross-Check</h3>
        <p className="card-subtitle">{pivotCrossCheck.summary}</p>
        <div className="detail-grid">
          <div className="detail-label">Workbook Status</div>
          <div>
            {isLiveResult
              ? 'Live Python counts verified; download Pivot-Ready Excel above to refresh native Excel PivotTable.'
              : 'Historical workbook verified (0 difference across 10 categories).'}
          </div>
        </div>
      </div>
    </div>
  );
}
