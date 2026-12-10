import { useMemo, useState } from 'react';
import complaintsData from '../data/complaints.json';

const ALL_COMPLAINTS = complaintsData.complaints;

function severityBadgeClass(severity) {
  if (severity === 'Critical') return 'badge badge-danger';
  if (severity === 'High') return 'badge badge-warn';
  return 'badge badge-neutral';
}

export default function ComplaintRecordsSection() {
  const [search, setSearch] = useState('');
  const [plantFilter, setPlantFilter] = useState('ALL');
  const [causeFilter, setCauseFilter] = useState('ALL');
  const [selected, setSelected] = useState(null);

  const plants = useMemo(
    () => Array.from(new Set(ALL_COMPLAINTS.map((c) => c.plant))).sort(),
    []
  );

  const causes = useMemo(
    () => Array.from(new Set(ALL_COMPLAINTS.map((c) => c.cause_category))).sort(),
    []
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_COMPLAINTS.filter((c) => {
      if (plantFilter !== 'ALL' && c.plant !== plantFilter) return false;
      if (causeFilter !== 'ALL' && c.cause_category !== causeFilter) return false;
      if (!q) return true;
      return (
        c.complaint_id.toLowerCase().includes(q) ||
        c.plant.toLowerCase().includes(q) ||
        c.cause_category.toLowerCase().includes(q) ||
        (c.ai_symptom_summary && c.ai_symptom_summary.toLowerCase().includes(q))
      );
    });
  }, [search, plantFilter, causeFilter]);

  const resetFilters = () => {
    setSearch('');
    setPlantFilter('ALL');
    setCauseFilter('ALL');
  };

  return (
    <div>
      <div className="section-header">
        <h2 className="section-title">Complaint Records</h2>
        <p className="section-desc">
          All 100 synthetic records from <span className="mono">PrecisionWorks_Pivot_Cross_Check.xlsx</span>.
          Click any row to inspect full recorded details.
        </p>
      </div>

      <div className="notice">
        <strong>Data transparency note:</strong> Raw complaint descriptions were not supplied in the
        saved workbook. For the 30 complaints included in{' '}
        <span className="mono">PrecisionWorks_30_Test_Cases.xlsx</span>, the saved{' '}
        <em>AI symptom summary</em> is shown and clearly labelled as AI output rather than raw
        input text.
      </div>

      <div className="card">
        <div className="filter-bar">
          <input
            type="text"
            className="input input-search"
            placeholder="Search by ID (e.g. PW-C-0015), plant, cause, or symptom..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search complaints"
          />

          <select
            className="select"
            value={plantFilter}
            onChange={(e) => setPlantFilter(e.target.value)}
            aria-label="Filter by plant"
          >
            <option value="ALL">All Plants (3)</option>
            {plants.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            className="select"
            value={causeFilter}
            onChange={(e) => setCauseFilter(e.target.value)}
            aria-label="Filter by cause"
          >
            <option value="ALL">All Causes (10)</option>
            {causes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {(search || plantFilter !== 'ALL' || causeFilter !== 'ALL') && (
            <button type="button" className="btn" onClick={resetFilters}>
              Reset
            </button>
          )}
        </div>

        <p className="card-subtitle">
          Showing <strong>{filtered.length}</strong> of <strong>{ALL_COMPLAINTS.length}</strong>{' '}
          complaints
        </p>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Complaint ID</th>
                <th>Plant</th>
                <th>Date</th>
                <th>Complaint Description / Symptom</th>
                <th>Predicted Cause</th>
                <th>Status</th>
                <th>Severity</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    No complaints match the current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr
                    key={c.complaint_id}
                    className="clickable-row"
                    onClick={() => setSelected(c)}
                  >
                    <td className="mono">{c.complaint_id}</td>
                    <td>{c.plant}</td>
                    <td className="mono">{c.complaint_date}</td>
                    <td>
                      {c.ai_symptom_summary ? (
                        <span>
                          <span className="badge badge-blue" style={{ marginRight: 6 }}>
                            AI summary
                          </span>
                          {c.ai_symptom_summary}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>
                          Raw description not supplied in workbook
                        </span>
                      )}
                    </td>
                    <td>{c.cause_category}</td>
                    <td>
                      <span
                        className={
                          c.classification_status === 'Classified'
                            ? 'badge badge-ok'
                            : 'badge badge-warn'
                        }
                      >
                        {c.classification_status}
                      </span>
                    </td>
                    <td>
                      <span className={severityBadgeClass(c.severity)}>{c.severity}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="complaint-modal-title"
          onClick={() => setSelected(null)}
        >
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 id="complaint-modal-title" className="card-title mono" style={{ margin: 0 }}>
                  {selected.complaint_id}
                </h3>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Run: {selected.run_id}
                </span>
              </div>
              <button type="button" className="btn btn-sm" onClick={() => setSelected(null)}>
                Close
              </button>
            </div>

            <div className="detail-grid">
              <div className="detail-label">Plant</div>
              <div>{selected.plant}</div>

              <div className="detail-label">Date</div>
              <div className="mono">{selected.complaint_date}</div>

              <div className="detail-label">Raw Description</div>
              <div style={{ color: 'var(--text-muted)' }}>
                Not supplied in the saved workbook files
              </div>

              <div className="detail-label">Predicted Cause</div>
              <div>
                <strong>{selected.cause_category}</strong>
              </div>

              <div className="detail-label">Ground Truth Cause</div>
              <div>
                {selected.ground_truth_cause}{' '}
                {selected.matches_ground_truth === '1' ? (
                  <span className="badge badge-ok">Matches</span>
                ) : (
                  <span className="badge badge-warn">Mismatch</span>
                )}
              </div>

              <div className="detail-label">Status</div>
              <div>{selected.classification_status}</div>

              <div className="detail-label">Severity</div>
              <div>
                <span className={severityBadgeClass(selected.severity)}>{selected.severity}</span>
              </div>

              <div className="detail-label">Safety Concern</div>
              <div>{selected.safety_concern === '1' ? 'Yes (Flagged)' : 'No'}</div>

              <div className="detail-label">Confidence</div>
              <div className="mono">{selected.confidence}</div>

              <div className="detail-label">Evidence Verified</div>
              <div>{selected.evidence_verified === '1' ? 'Yes (flag = 1)' : 'No'}</div>

              {selected.test_case_id && (
                <>
                  <div className="detail-label">30-Case Test ID</div>
                  <div className="mono">
                    {selected.test_case_id} ({selected.test_case_score})
                  </div>

                  <div className="detail-label">AI Symptom Summary</div>
                  <div>{selected.ai_symptom_summary}</div>

                  <div className="detail-label">Saved ChatGPT Output</div>
                  <div className="code-box">{selected.chatgpt_output_raw}</div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
