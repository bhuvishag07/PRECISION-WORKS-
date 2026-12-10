import { useState } from 'react';
import { PROMPT_LIBRARY, WORKFLOW_STAGES } from '../data/caseStudyData';

export default function AIWorkflowSection() {
  const [selectedPromptId, setSelectedPromptId] = useState(PROMPT_LIBRARY[0].id);
  const [copied, setCopied] = useState(false);
  const [sampleText, setSampleText] = useState(PROMPT_LIBRARY[0].sampleInput);
  const [manualResponse, setManualResponse] = useState('');

  const activePrompt =
    PROMPT_LIBRARY.find((p) => p.id === selectedPromptId) || PROMPT_LIBRARY[0];

  const handleSelectPrompt = (id) => {
    setSelectedPromptId(id);
    const found = PROMPT_LIBRARY.find((p) => p.id === id);
    if (found) {
      setSampleText(found.sampleInput);
      setCopied(false);
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(activePrompt.promptText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div>
      <div className="section-header">
        <h2 className="section-title">AI Workflow</h2>
        <p className="section-desc">
          Four-stage manual ChatGPT Free + n8n Cloud + Python/Excel verification workflow, with
          prompts from the project Prompt Library.
        </p>
      </div>

      <div className="card">
        <h3 className="card-title">Project Workflow Diagram</h3>
        <p className="card-subtitle">
          AI outputs are draft suggestions only; human supervisors and safety reviewers retain final
          decision authority.
        </p>

        <div className="workflow-diagram">
          {WORKFLOW_STAGES.map((step) => (
            <div className="workflow-step" key={step.stage}>
              <div className="workflow-step-num">Stage {step.stage}</div>
              <h4 className="workflow-step-title">{step.title}</h4>
              <div className="workflow-step-tool">{step.tool}</div>
              <p className="workflow-step-desc">{step.description}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="notice-warn">
        <strong>Offline Demonstration Mode:</strong> This dashboard is not connected to a live AI
        model or paid API. During the project, prompts were run manually in ChatGPT Free. Below,{' '}
        <strong>Actual Recorded Output</strong> is clearly separated from any{' '}
        <strong>Manually Pasted Demo Response</strong>.
      </div>

      <div className="card">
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
            <h3 className="card-title">Prompt Library &amp; Demonstration Area</h3>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              Select a prompt from <span className="mono">Prompt Library.docx</span>, copy it, or
              test pasting complaint text and a response during your presentation.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {PROMPT_LIBRARY.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`btn btn-sm ${p.id === activePrompt.id ? 'btn-primary' : ''}`}
                onClick={() => handleSelectPrompt(p.id)}
              >
                {p.id}
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginBottom: 12, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
          <strong>{activePrompt.name}</strong> · {activePrompt.stage} ·{' '}
          <span className="badge badge-neutral">{activePrompt.provenance}</span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <strong style={{ fontSize: '0.85rem' }}>Prompt Template ({activePrompt.id})</strong>
          <button type="button" className="btn btn-sm" onClick={handleCopyPrompt}>
            {copied ? 'Copied!' : 'Copy Prompt'}
          </button>
        </div>
        <div className="code-box" style={{ marginBottom: 16 }}>
          {activePrompt.promptText}
        </div>

        <div className="grid-2">
          <div>
            <label
              htmlFor="sample-complaint-input"
              style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: 6 }}
            >
              Sample Complaint Text (Editable for Live Demo)
            </label>
            <textarea
              id="sample-complaint-input"
              className="textarea"
              rows={5}
              style={{ width: '100%', marginBottom: 12 }}
              value={sampleText}
              onChange={(e) => setSampleText(e.target.value)}
            />

            <label
              htmlFor="manual-ai-output"
              style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: 6 }}
            >
              Paste AI-Generated Response (Manual Demo Scratchpad)
            </label>
            <textarea
              id="manual-ai-output"
              className="textarea"
              rows={6}
              style={{ width: '100%' }}
              placeholder="Paste a response obtained manually from ChatGPT or Claude here for live walkthrough..."
              value={manualResponse}
              onChange={(e) => setManualResponse(e.target.value)}
            />
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <strong style={{ fontSize: '0.85rem' }}>
                Actual Recorded Project Output ({activePrompt.id})
              </strong>
              <span className="badge badge-ok">Recorded Result</span>
            </div>
            <div className="code-box" style={{ maxHeight: 280 }}>
              {activePrompt.sampleRecordedOutput}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
