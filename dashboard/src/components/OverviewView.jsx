import { INCIDENT_REPORTS_DISPLAYED } from '../data/caseStudyData';

export default function OverviewView({
  analytics,
  dataSourceLabel,
  activeReports,
  activeJob,
  onNavigate,
}) {
  const maxCause = Math.max(1, ...analytics.rootCauses.map((d) => d.count));
  const latestReports = (activeReports && activeReports.length > 0
    ? activeReports
    : INCIDENT_REPORTS_DISPLAYED
  ).slice(0, 4);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Manufacturing Quality &amp; Root-Cause Overview</h2>
          <p className="page-subtitle">
            Editorial summary of machining complaints across Chakan, Bhosari, and Talegaon plants.
            Active dataset: <strong>{dataSourceLabel}</strong>
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => onNavigate('upload')}>
          Upload Dataset
        </button>
      </div>

      <div className="kpi-grid-5">
        <div className="metric-card">
          <div className="metric-label">Total Complaints</div>
          <div className="metric-value">{analytics.total}</div>
          <div className="metric-note">{analytics.plants.length} Pune plants</div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Classified</div>
          <div className="metric-value">{analytics.classified}</div>
          <div className="metric-note">
            {analytics.total > 0
              ? `${((analytics.classified / analytics.total) * 100).toFixed(1)}% assigned`
              : 'No records'}
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Uncertain</div>
          <div className="metric-value">{analytics.uncertain}</div>
          <div className="metric-note">Requires supervisor review</div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Safety-Flagged</div>
          <div className="metric-value">{analytics.safetyFlaggedCount}</div>
          <div className="metric-note">Escalated for safety check</div>
        </div>

        <div className="metric-card featured">
          <div className="metric-label">Top Three Causes</div>
          <div className="metric-value">{analytics.topThreePercent}%</div>
          <div className="metric-note">
            {analytics.topThreeCount} of {analytics.total} complaints
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="editorial-card">
          <h3 className="card-title">Root-Cause Distribution</h3>
          <p className="card-subtitle">
            Calculated dynamically from active records. Top three causes are emphasized in Cherry.
          </p>
          <div className="bar-list">
            {analytics.rootCauses.map((item) => (
              <div className="bar-row" key={item.cause}>
                <div className="bar-label">
                  <span>{item.cause}</span>
                  {item.isTopThree && <span className="badge badge-cherry">Top 3</span>}
                </div>
                <div className="bar-track">
                  <div
                    className={`bar-fill ${item.rank === 1 ? 'rank1' : item.isTopThree ? 'top3' : ''}`}
                    style={{ width: `${(item.count / maxCause) * 100}%` }}
                  />
                </div>
                <div className="bar-value">
                  {item.count} ({item.percent}%)
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="editorial-card">
            <h3 className="card-title">Plant-Wise Distribution</h3>
            <p className="card-subtitle">Complaint volume across PrecisionWorks facilities.</p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Plant</th>
                    <th>Complaints</th>
                    <th>Share</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.plants.map((p) => (
                    <tr key={p.name}>
                      <td>{p.name}</td>
                      <td className="mono">{p.count}</td>
                      <td className="mono">{p.percent}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="editorial-card editorial-card-rose">
            <h3 className="card-title">Recent Analysis Activity</h3>
            <p className="card-subtitle">Actual recorded or live workflow execution status.</p>
            {activeJob ? (
              <div className="detail-grid">
                <div className="detail-label">Active Run</div>
                <div className="mono">{activeJob.run_id}</div>
                <div className="detail-label">Dataset</div>
                <div>{activeJob.filename}</div>
                <div className="detail-label">Status</div>
                <div>
                  <span className="badge badge-deep">{activeJob.status}</span>
                </div>
                <div className="detail-label">Processed</div>
                <div className="mono">
                  {activeJob.processed_count} / {activeJob.total_count}
                </div>
              </div>
            ) : (
              <div className="detail-grid">
                <div className="detail-label">Baseline Run</div>
                <div className="mono">RUN-20261208-142417</div>
                <div className="detail-label">Dataset</div>
                <div>100 synthetic records (saved historical workbook)</div>
                <div className="detail-label">Live Engine</div>
                <div>Upload a CSV or Excel file to trigger FastAPI → Zapier → Gemini</div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="editorial-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14,
          }}
        >
          <div>
            <h3 className="card-title">Latest Incident Reports</h3>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              AI-drafted incident summaries awaiting or under human supervisor review.
            </p>
          </div>
          <button type="button" className="btn btn-sm" onClick={() => onNavigate('reports')}>
            View All Reports
          </button>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Complaint ID</th>
                <th>Plant</th>
                <th>Identified Cause</th>
                <th>Severity</th>
                <th>Review Status</th>
              </tr>
            </thead>
            <tbody>
              {latestReports.map((r) => (
                <tr key={r.complaintId || r.complaint_id}>
                  <td className="mono">{r.complaintId || r.complaint_id}</td>
                  <td>{r.plant || '—'}</td>
                  <td>{r.category || r.root_cause_category || r.cause_category}</td>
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
                    <span className="badge badge-cherry">
                      {r.human_review_status || 'Pending Human Review'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
