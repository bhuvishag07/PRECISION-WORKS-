import { useEffect, useMemo, useState } from 'react';
import { FULL_PROMPT_LIBRARY } from '../data/caseStudyExtras';

export default function RawAndPromptsView({ onJobStarted }) {
  const [rawState, setRawState] = useState({ loading: true, error: '', data: null });
  const [search, setSearch] = useState('');
  const [plantFilter, setPlantFilter] = useState('ALL');
  const [runLimit, setRunLimit] = useState(5);
  const [starting, setStarting] = useState(false);
  const [selectedPromptId, setSelectedPromptId] = useState(FULL_PROMPT_LIBRARY[0].id);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/dataset/raw')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load raw dataset from FastAPI.');
        return res.json();
      })
      .then((data) => {
        if (!cancelled) setRawState({ loading: false, error: '', data });
      })
      .catch((err) => {
        if (!cancelled) setRawState({ loading: false, error: err.message, data: null });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const complaints = rawState.data?.complaints || [];
  const validation = rawState.data?.validation;

  const plants = useMemo(
    () => Array.from(new Set(complaints.map((c) => c.plant))).sort(),
    [complaints]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (plantFilter !== 'ALL' && c.plant !== plantFilter) return false;
      if (!q) return true;
      return (
        c.complaint_id.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.plant.toLowerCase().includes(q)
      );
    });
  }, [complaints, search, plantFilter]);

  const activePrompt =
    FULL_PROMPT_LIBRARY.find((p) => p.id === selectedPromptId) || FULL_PROMPT_LIBRARY[0];

  const handleLoadAndAnalyze = async () => {
    setStarting(true);
    try {
      const loadRes = await fetch('/api/dataset/raw/load', { method: 'POST' });
      const loadData = await loadRes.json();
      if (!loadRes.ok) throw new Error(loadData.detail || 'Failed to load raw dataset.');

      const anRes = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataset_id: loadData.dataset_id,
          test_limit: runLimit === 100 ? null : runLimit,
        }),
      });
      const anData = await anRes.json();
      if (!anRes.ok) throw new Error(anData.detail || 'Failed to start Zapier analysis.');
      onJobStarted(anData.job_id);
    } catch (err) {
      setRawState((prev) => ({ ...prev, error: err.message }));
    } finally {
      setStarting(false);
    }
  };

  const handleCopyPrompt = async () => {
    const fullText = `ROLE\n${activePrompt.role}\n\nCONTEXT\n${activePrompt.context}\n\nTASK\n${activePrompt.task}\n\nCONSTRAINTS\n${activePrompt.constraints}\n\nEXAMPLE INPUT\n${activePrompt.exampleInput}\n\nEXAMPLE OUTPUT\n${activePrompt.exampleOutput}\n\nFORMAT\n${activePrompt.format}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleExportPromptsJson = () => {
    const blob = new Blob([JSON.stringify(FULL_PROMPT_LIBRARY, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'precisionworks_prompt_library.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Raw Dataset &amp; Prompt Library</h2>
          <p className="page-subtitle">
            Inspect all 100 original synthetic complaints (strictly separate from AI outputs) and
            the 6-stage reusable Prompt Library.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <a className="btn" href="/api/export/raw/csv" download>
            Download Raw CSV
          </a>
          <a className="btn" href="/api/export/raw/json" download>
            Download Raw JSON
          </a>
        </div>
      </div>

      {rawState.error && (
        <div className="banner banner-danger">
          <strong>Error:</strong> {rawState.error}
        </div>
      )}

      {validation && (
        <div className="banner">
          <strong>Gate 1 Validation ({validation.passed ? 'PASSED' : 'FAILED'}):</strong>{' '}
          {validation.record_count} records · {validation.unique_ids} unique IDs ·{' '}
          {validation.plants_represented.length} plants represented ·{' '}
          <em>All data is synthetic for Case Study 131.</em>
        </div>
      )}

      <div className="editorial-card">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            marginBottom: 14,
          }}
        >
          <div>
            <h3 className="card-title">100 Original Synthetic Complaints</h3>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              Showing {filtered.length} of {complaints.length} records (PW-C-0001 to PW-C-0100).
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <select
              className="select"
              value={runLimit}
              onChange={(e) => setRunLimit(Number(e.target.value))}
              aria-label="Select batch size to run"
            >
              <option value={5}>Run 5-Complaint Test</option>
              <option value={30}>Run 30-Case Audit Set</option>
              <option value={100}>Run All 100 Complaints</option>
            </select>
            <button
              type="button"
              className="btn btn-primary"
              disabled={starting || complaints.length === 0}
              onClick={handleLoadAndAnalyze}
            >
              {starting ? 'Dispatching...' : 'Send to Zapier + Gemini'}
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
          <input
            type="text"
            className="input"
            style={{ flex: 1, minWidth: 220 }}
            placeholder="Search by complaint ID, plant, or raw description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="select"
            value={plantFilter}
            onChange={(e) => setPlantFilter(e.target.value)}
          >
            <option value="ALL">All Plants ({plants.length})</option>
            {plants.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="table-wrap" style={{ maxHeight: 360, overflowY: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>Complaint ID</th>
                <th>Date</th>
                <th>Plant</th>
                <th>Original Free-Text Description</th>
              </tr>
            </thead>
            <tbody>
              {rawState.loading ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    Loading raw dataset...
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.complaint_id}>
                    <td className="mono">
                      <strong>{c.complaint_id}</strong>
                    </td>
                    <td className="mono">{c.complaint_date}</td>
                    <td>{c.plant}</td>
                    <td>{c.description}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="editorial-card editorial-card-rose">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <div>
            <h3 className="card-title">Prompt Library (6 Prompts · 6 Building Blocks)</h3>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              Reusable templates with Role, Context, Task, Constraints, Examples, Format, and
              version history.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-sm" onClick={handleCopyPrompt}>
              {copied ? 'Copied!' : 'Copy Prompt'}
            </button>
            <button type="button" className="btn btn-sm" onClick={handleExportPromptsJson}>
              Export Prompts JSON
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
          {FULL_PROMPT_LIBRARY.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`btn btn-sm ${p.id === activePrompt.id ? 'btn-primary' : ''}`}
              onClick={() => {
                setSelectedPromptId(p.id);
                setCopied(false);
              }}
            >
              {p.id}
            </button>
          ))}
        </div>

        <div className="detail-grid" style={{ marginBottom: 14 }}>
          <div className="detail-label">Prompt Name</div>
          <div>
            <strong>{activePrompt.name}</strong> (v{activePrompt.version}) · {activePrompt.stage}
          </div>

          <div className="detail-label">Placeholders</div>
          <div className="mono">{activePrompt.placeholders.join(', ')}</div>

          <div className="detail-label">Interface Contract</div>
          <div>{activePrompt.interfaceContract}</div>

          <div className="detail-label">Validation Gate</div>
          <div>{activePrompt.validationGate}</div>

          <div className="detail-label">1. Role</div>
          <div>{activePrompt.role}</div>

          <div className="detail-label">2. Context</div>
          <div>{activePrompt.context}</div>

          <div className="detail-label">3. Task</div>
          <div>{activePrompt.task}</div>

          <div className="detail-label">4. Constraints</div>
          <div style={{ color: 'var(--deep-cherry)', fontWeight: 500 }}>
            {activePrompt.constraints}
          </div>

          <div className="detail-label">5. Example Input</div>
          <div className="code-box">{activePrompt.exampleInput}</div>

          <div className="detail-label">5. Example Output</div>
          <div className="code-box">{activePrompt.exampleOutput}</div>

          <div className="detail-label">6. Format</div>
          <div>{activePrompt.format}</div>

          <div className="detail-label">Version History</div>
          <div>
            {activePrompt.versionHistory.map((vh) => (
              <div key={vh.version} style={{ marginBottom: 4 }}>
                <span className="badge badge-cherry" style={{ marginRight: 6 }}>
                  {vh.version}
                </span>
                {vh.change} <em>({vh.reason})</em>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
