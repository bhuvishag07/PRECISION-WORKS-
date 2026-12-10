import { useRef, useState } from 'react';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function UploadView({ onJobStarted }) {
  const fileInputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [startingAnalysis, setStartingAnalysis] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [testMode, setTestMode] = useState(true);

  const handleFile = async (file) => {
    if (!file) return;
    setErrorMsg('');
    setUploadResult(null);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload/preview', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Upload failed.');
      }
      setUploadResult(data);
    } catch (err) {
      setErrorMsg(
        err.message === 'Failed to fetch'
          ? 'Cannot reach FastAPI backend at /api/upload/preview. Ensure the FastAPI server is running on port 8000.'
          : err.message
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleAnalyze = async () => {
    if (!uploadResult?.dataset_id) return;
    setStartingAnalysis(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dataset_id: uploadResult.dataset_id,
          test_limit: testMode ? 5 : null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Failed to start analysis job.');
      }
      onJobStarted(data.job_id);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setStartingAnalysis(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2 className="page-title">Dataset Upload</h2>
          <p className="page-subtitle">
            Upload a CSV or Excel (<span className="mono">.xlsx</span>) complaint file for schema
            validation and live Zapier + Gemini processing.
          </p>
        </div>
      </div>

      <div className="editorial-card">
        <div
          className={`dropzone ${dragging ? 'dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xlsm"
            style={{ display: 'none' }}
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          <h3 className="card-title" style={{ marginBottom: 6 }}>
            {uploading ? 'Parsing and validating dataset...' : 'Drop CSV or Excel file here'}
          </h3>
          <p style={{ margin: '0 0 16px 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            Required columns: <span className="mono">complaint_id</span>,{' '}
            <span className="mono">plant</span>, <span className="mono">complaint_date</span>, and{' '}
            <span className="mono">description</span> (or <span className="mono">cause_category</span>).
          </p>
          <button
            type="button"
            className="btn"
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
          >
            Browse Files
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="banner banner-danger">
          <strong>Upload Error:</strong> {errorMsg}
        </div>
      )}

      {uploadResult && (
        <div className="editorial-card">
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              marginBottom: 16,
            }}
          >
            <div>
              <h3 className="card-title">{uploadResult.filename}</h3>
              <p className="card-subtitle" style={{ marginBottom: 0 }}>
                Size: <strong>{formatBytes(uploadResult.file_size)}</strong> · Rows:{' '}
                <strong>{uploadResult.row_count}</strong>
                {uploadResult.sheet_used ? ` · Sheet: ${uploadResult.sheet_used}` : ''}
              </p>
            </div>

            <div>
              {uploadResult.valid ? (
                <span className="badge badge-ok">Validation Passed</span>
              ) : (
                <span className="badge badge-danger">Validation Failed</span>
              )}
            </div>
          </div>

          {!uploadResult.valid && uploadResult.errors?.length > 0 && (
            <div className="banner banner-danger">
              <strong>Validation Errors:</strong>
              <ul style={{ margin: '6px 0 0 0', paddingLeft: 18 }}>
                {uploadResult.errors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {uploadResult.preview?.length > 0 && (
            <>
              <h4 style={{ margin: '0 0 8px 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Dataset Preview (First {uploadResult.preview.length} rows)
              </h4>
              <div className="table-wrap" style={{ marginBottom: 18 }}>
                <table>
                  <thead>
                    <tr>
                      <th>Complaint ID</th>
                      <th>Plant</th>
                      <th>Date</th>
                      <th>Description / Cause</th>
                    </tr>
                  </thead>
                  <tbody>
                    {uploadResult.preview.map((row, i) => (
                      <tr key={row.complaint_id || i}>
                        <td className="mono">{row.complaint_id || '—'}</td>
                        <td>{row.plant || '—'}</td>
                        <td className="mono">{row.complaint_date || '—'}</td>
                        <td>{row.description || row.cause_category || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {uploadResult.valid && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                paddingTop: 14,
                borderTop: '1px solid var(--border-subtle)',
              }}
            >
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem' }}>
                <input
                  type="checkbox"
                  checked={testMode}
                  onChange={(e) => setTestMode(e.target.checked)}
                />
                <span>
                  <strong>Safe Small Test Mode:</strong> Process first 5 complaints first before
                  running all {uploadResult.row_count}
                </span>
              </label>

              <button
                type="button"
                className="btn btn-primary"
                disabled={startingAnalysis}
                onClick={handleAnalyze}
              >
                {startingAnalysis ? 'Starting Analysis...' : 'Analyze Dataset'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
