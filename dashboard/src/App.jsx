import { useEffect, useState } from 'react';
import baselineData from './data/complaints.json';
import { useDatasetAnalytics } from './utils/analytics';
import OverviewView from './components/OverviewView';
import UploadView from './components/UploadView';
import AnalysisView from './components/AnalysisView';
import RootCauseView from './components/RootCauseView';
import ReportsView from './components/ReportsView';
import ValidationView from './components/ValidationView';
import SettingsView from './components/SettingsView';
import RawAndPromptsView from './components/RawAndPromptsView';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'raw', label: 'Raw Dataset & Prompts' },
  { id: 'upload', label: 'Dataset Upload' },
  { id: 'analysis', label: 'AI Analysis' },
  { id: 'rca', label: 'Root Cause Intelligence' },
  { id: 'reports', label: 'Incident Reports' },
  { id: 'validation', label: 'Validation & Verification' },
  { id: 'settings', label: 'Settings' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [health, setHealth] = useState(null);
  const [activeJobId, setActiveJobId] = useState(null);
  const [activeJob, setActiveJob] = useState(null);

  const fetchHealth = async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        setHealth(await res.json());
      } else {
        setHealth(null);
      }
    } catch {
      setHealth(null);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  // Poll active analysis job while queued or processing
  useEffect(() => {
    if (!activeJobId) return;
    let cancelled = false;

    const poll = async () => {
      try {
        const res = await fetch(`/api/jobs/${activeJobId}`);
        if (!res.ok) return;
        const job = await res.json();
        if (!cancelled) {
          setActiveJob(job);
          if (
            job.status === 'queued' ||
            job.status === 'processing' ||
            job.status === 'awaiting_callback'
          ) {
            setTimeout(poll, 1500);
          }
        }
      } catch {
        // Ignore transient poll errors
      }
    };

    poll();
    return () => {
      cancelled = true;
    };
  }, [activeJobId]);

  const liveRecords = activeJob?.status === 'completed' ? activeJob.results?.records : null;
  const liveReports = activeJob?.status === 'completed' ? activeJob.results?.reports : null;
  const activeRecords = liveRecords && liveRecords.length > 0 ? liveRecords : baselineData.complaints;
  const isLiveResult = Boolean(liveRecords && liveRecords.length > 0);
  const dataSourceLabel = isLiveResult
    ? `${activeJob.filename} (Live Zapier + Gemini)`
    : 'Baseline 100-Record Dataset (PW-C-0001 to PW-C-0100)';

  const analytics = useDatasetAnalytics(activeRecords);

  const handleJobStarted = (jobId) => {
    setActiveJobId(jobId);
    setActiveTab('analysis');
  };

  return (
    <div className="saas-shell">
      <aside className="sidebar">
        <div className="brand-lockup">
          <div className="brand-eyebrow">Case Study 131 · Pune Plants</div>
          <h1 className="brand-name">PrecisionWorks</h1>
          <p className="brand-sub">Manufacturing Quality &amp; Safety</p>
        </div>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div>Bhuvisha Gohil · Roll 150096725190</div>
          <div>ITM Skills University</div>
        </div>
      </aside>

      <div className="workspace-main">
        <header className="topbar">
          <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Active Source: <strong style={{ color: 'var(--dark-cocoa)' }}>{dataSourceLabel}</strong>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <span className="status-chip">
              <span className={`dot ${health?.status === 'ok' ? 'ok' : 'warn'}`} />
              FastAPI: {health?.status === 'ok' ? 'Connected' : 'Offline'}
            </span>
            <span className="status-chip">
              <span className={`dot ${health?.zapier_configured ? 'ok' : 'warn'}`} />
              Zapier Hook: {health?.zapier_configured ? 'Configured' : 'Setup Needed'}
            </span>
          </div>
        </header>

        <nav className="mobile-nav" aria-label="Mobile navigation">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`btn btn-sm ${activeTab === item.id ? 'btn-primary' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <main className="content-area">
          {activeTab === 'overview' && (
            <OverviewView
              analytics={analytics}
              dataSourceLabel={dataSourceLabel}
              activeReports={liveReports}
              activeJob={activeJob}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'raw' && <RawAndPromptsView onJobStarted={handleJobStarted} />}
          {activeTab === 'upload' && <UploadView onJobStarted={handleJobStarted} />}
          {activeTab === 'analysis' && (
            <AnalysisView
              activeJob={activeJob}
              zapierConfigured={Boolean(health?.zapier_configured)}
              onNavigate={setActiveTab}
            />
          )}
          {activeTab === 'rca' && <RootCauseView records={activeRecords} />}
          {activeTab === 'reports' && (
            <ReportsView
              records={activeRecords}
              liveReports={liveReports}
              activeJobId={activeJobId}
            />
          )}
          {activeTab === 'validation' && (
            <ValidationView
              analytics={analytics}
              isLiveResult={isLiveResult}
              activeJobId={activeJobId}
            />
          )}
          {activeTab === 'settings' && (
            <SettingsView health={health} onRefreshHealth={fetchHealth} />
          )}
        </main>
      </div>
    </div>
  );
}
