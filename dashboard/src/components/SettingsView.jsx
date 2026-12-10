export default function SettingsView({ health, onRefreshHealth }) {
  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Settings &amp; Zapier Integration</h2>
          <p className="page-subtitle">
            Backend connectivity, AI processing configuration, and 4-step Zapier workflow setup.
          </p>
        </div>
        <button type="button" className="btn" onClick={onRefreshHealth}>
          Refresh Connection Status
        </button>
      </div>

      <div className="kpi-grid-4">
        <div className="metric-card">
          <div className="metric-label">FastAPI Backend</div>
          <div className="metric-value" style={{ fontSize: '1.3rem' }}>
            {health?.status === 'ok' ? 'Connected' : 'Offline'}
          </div>
          <div className="metric-note">Proxied at /api</div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Zapier Catch Raw Hook</div>
          <div className="metric-value" style={{ fontSize: '1.3rem' }}>
            {health?.zapier_configured ? 'Configured' : 'Not Configured'}
          </div>
          <div className="metric-note">Stored in backend/.env only</div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Batch Size</div>
          <div className="metric-value">{health?.batch_size || 1}</div>
          <div className="metric-note">Complaints per Zapier execution</div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Request Timeout</div>
          <div className="metric-value">{health?.timeout_seconds || 60}s</div>
          <div className="metric-note">With 3x exponential backoff</div>
        </div>
      </div>

      <div className="editorial-card">
        <h3 className="card-title">Security &amp; Credential Policy</h3>
        <p className="card-subtitle">
          API keys, Gemini credentials, and Zapier webhook secrets are never stored in the browser
          or exposed by the API.
        </p>
        <div className="detail-grid">
          <div className="detail-label">AI Provider</div>
          <div>Google AI Studio Gemini (executed inside Zapier 4-step workflow)</div>

          <div className="detail-label">Secret Storage</div>
          <div>
            <span className="mono">backend/.env</span> (excluded via <span className="mono">.gitignore</span>)
          </div>

          <div className="detail-label">Data Flow</div>
          <div>
            React Frontend → FastAPI Backend → Zapier Catch Raw Hook → Code by Zapier → Google
            Gemini → Custom Request Callback → Deterministic Python Aggregation → React Frontend
          </div>
        </div>
      </div>

      <div className="editorial-card editorial-card-rose">
        <h3 className="card-title">4-Step Zapier Workflow Configuration</h3>
        <p className="card-subtitle">
          Approved architecture (<span className="mono">BATCH_SIZE=1</span>, no Looping by Zapier):
        </p>
        <ol style={{ margin: 0, paddingLeft: 20, fontSize: '0.88rem', lineHeight: 1.75 }}>
          <li>
            <strong>Step 1 — Webhooks by Zapier (Catch Raw Hook):</strong> Receives{' '}
            <span className="mono">job_id</span>, <span className="mono">run_id</span>,{' '}
            <span className="mono">batch_index</span>, <span className="mono">total_batches</span>,{' '}
            <span className="mono">complaints</span>, and <span className="mono">callback_url</span>.
          </li>
          <li>
            <strong>Step 2 — Code by Zapier:</strong> Parses <span className="mono">raw_body</span>,
            validates metadata, and prepares <span className="mono">complaint_json</span> for Gemini.
          </li>
          <li>
            <strong>Step 3 — Google AI Studio (Gemini — Send Prompt):</strong> Extracts structured
            facts into an <span className="mono">extractions</span> array without fabricating causes.
          </li>
          <li>
            <strong>Step 4 — Webhooks by Zapier (Custom Request POST):</strong> Sends{' '}
            <span className="mono">job_id</span>, <span className="mono">run_id</span>,{' '}
            <span className="mono">batch_index</span>, <span className="mono">total_batches</span>,{' '}
            <span className="mono">status</span>, and <span className="mono">gemini_output</span> to{' '}
            <span className="mono">callback_url</span> with header{' '}
            <span className="mono">X-Webhook-Secret</span>.
          </li>
        </ol>
      </div>
    </div>
  );
}
