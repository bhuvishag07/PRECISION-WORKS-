export default function AnalysisView({ activeJob, zapierConfigured, onNavigate }) {
  if (!activeJob) {
    return (
      <div>
        <div className="page-header">
          <div>
            <h2 className="page-title">AI Analysis</h2>
            <p className="page-subtitle">
              Real-time pipeline orchestration: FastAPI → Zapier Catch Raw Hook → Google Gemini →
              Deterministic Aggregation.
            </p>
          </div>
        </div>

        <div className="editorial-card">
          <h3 className="card-title">No Active Analysis Job</h3>
          <p className="card-subtitle">
            Upload a CSV or Excel complaint dataset and click <strong>Analyze Dataset</strong> to
            run live Zapier + Gemini processing.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('upload')}>
              Go to Dataset Upload
            </button>
            <button type="button" className="btn" onClick={() => onNavigate('settings')}>
              Check Zapier Configuration
            </button>
          </div>
        </div>
      </div>
    );
  }

  const pct =
    activeJob.total_count > 0
      ? Math.round((activeJob.processed_count / activeJob.total_count) * 100)
      : 0;

  const isCompleted = activeJob.status === 'completed';
  const isFailed = activeJob.status === 'failed' || activeJob.status === 'not_configured';
  const gateLogs = activeJob.gate_logs || activeJob.results?.gate_logs || [];

  const handleRetryFailed = async () => {
    try {
      await fetch(`/api/jobs/${activeJob.job_id}/retry-failed`, { method: 'POST' });
    } catch {
      // ignore
    }
  };

  const stages = [
    {
      name: 'Extraction (EXT-v2.0)',
      status:
        activeJob.status === 'not_configured'
          ? 'Blocked (Zapier URL missing)'
          : isCompleted
            ? 'Completed'
            : activeJob.status === 'awaiting_callback'
              ? 'Dispatched to Zapier'
              : activeJob.processed_count > 0
                ? 'Running'
                : 'Pending',
    },
    {
      name: 'Classification (CLS-v2.0)',
      status:
        activeJob.status === 'not_configured'
          ? 'Blocked (Zapier URL missing)'
          : isCompleted
            ? 'Completed'
            : activeJob.status === 'awaiting_callback' || activeJob.status === 'processing'
              ? 'Processing in Zapier + Gemini'
              : 'Pending',
    },
    {
      name: 'Root-Cause Aggregation',
      status: isCompleted ? 'Verified (Python)' : 'Waiting for batches',
    },
    {
      name: 'Report Generation (RPT-v2.0)',
      status: isCompleted ? 'Completed' : 'Waiting for batches',
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">AI Analysis Pipeline</h2>
          <p className="page-subtitle">
            Run <span className="mono">{activeJob.run_id}</span> · Dataset:{' '}
            <strong>{activeJob.filename}</strong>
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {isFailed && activeJob.status === 'failed' && (
            <button type="button" className="btn" onClick={handleRetryFailed}>
              Retry Failed Batches
            </button>
          )}
          {isFailed && (
            <button type="button" className="btn" onClick={() => onNavigate('upload')}>
              Retry from Upload
            </button>
          )}
          {isCompleted && (
            <a
              className="btn"
              href={`/api/export/pivot-workbook?job_id=${activeJob.job_id}`}
              download
            >
              Export Pivot-Ready Excel
            </a>
          )}
          {isCompleted && (
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('overview')}>
              View Updated Dashboard
            </button>
          )}
        </div>
      </div>

      {activeJob.status === 'not_configured' && (
        <div className="banner banner-warn">
          <strong>Zapier Catch Hook Not Configured:</strong> {activeJob.error}{' '}
          <button
            type="button"
            className="btn btn-sm"
            style={{ marginLeft: 8 }}
            onClick={() => onNavigate('settings')}
          >
            View Setup Instructions
          </button>
        </div>
      )}

      {activeJob.status === 'failed' && (
        <div className="banner banner-danger">
          <strong>Pipeline Error:</strong> {activeJob.error}
        </div>
      )}

      <div className="kpi-grid-4">
        <div className="metric-card">
          <div className="metric-label">Processing Status</div>
          <div className="metric-value" style={{ fontSize: '1.3rem', textTransform: 'capitalize' }}>
            {activeJob.status.replace('_', ' ')}
          </div>
          <div className="metric-note">{zapierConfigured ? 'Zapier Catch Hook Ready' : 'Setup Required'}</div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Complaints Processed</div>
          <div className="metric-value">
            {activeJob.processed_count} / {activeJob.total_count}
          </div>
          <div className="metric-note">{pct}% complete</div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Batch Progress</div>
          <div className="metric-value">
            {activeJob.current_batch} / {activeJob.total_batches || 1}
          </div>
          <div className="metric-note">Batched to respect Gemini rate limits</div>
        </div>

        <div className="metric-card featured">
          <div className="metric-label">Current Stage</div>
          <div className="metric-value" style={{ fontSize: '1.05rem', fontFamily: 'var(--font-sans)' }}>
            {activeJob.stage}
          </div>
          <div className="metric-note">Live backend job state</div>
        </div>
      </div>

      <div className="editorial-card">
        <h3 className="card-title">Pipeline Stage Status</h3>
        <p className="card-subtitle">
          Progress reflects actual responses returned by the Zapier + Gemini workflow.
        </p>
        <div className="progress-track" style={{ marginBottom: 18 }}>
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>

        <div className="grid-2">
          {stages.map((st) => (
            <div
              key={st.name}
              style={{
                padding: '12px 14px',
                borderRadius: 8,
                backgroundColor: 'var(--surface-tint)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontWeight: 600, fontSize: '0.86rem' }}>{st.name}</span>
              <span className={`badge ${isFailed ? 'badge-warn' : 'badge-cherry'}`}>
                {st.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {gateLogs.length > 0 && (
        <div className="editorial-card">
          <h3 className="card-title">Interface Contract &amp; Validation Gates</h3>
          <p className="card-subtitle">
            Automated checks between workflow stages to prevent invalid data or inflated counts.
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Validation Gate</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {gateLogs.map((g) => (
                  <tr key={g.gate}>
                    <td>
                      <strong>{g.gate}</strong>
                    </td>
                    <td>
                      <span className={`badge ${g.passed ? 'badge-ok' : 'badge-danger'}`}>
                        {g.passed ? 'Passed' : 'Failed'}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.82rem' }}>
                      {g.errors?.length > 0
                        ? g.errors.join('; ')
                        : g.warnings?.length > 0
                          ? g.warnings.join('; ')
                          : 'All contract checks passed.'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
