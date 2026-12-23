import React, { useEffect, useState } from 'react';
import { Play, ScanSearch, ShieldAlert } from 'lucide-react';
import { api } from '../services/api';
import { sampleCode } from '../data/mockData';

export default function ScannerPage({ projects, activeProject, onSelectProject, onRefreshProjects, onNavigate }) {
  const [findings, setFindings] = useState([]);
  const [severityFilter, setSeverityFilter] = useState('All');
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [code, setCode] = useState(sampleCode);
  const [codeScanning, setCodeScanning] = useState(false);
  const [codeResults, setCodeResults] = useState([]);

  const loadFindings = async (projId) => {
    if (!projId) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.getFindings(projId);
      setFindings(res.findings || []);
    } catch (err) {
      setError(err.message || 'Failed to load findings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeProject?.id) {
      loadFindings(activeProject.id);
    }
  }, [activeProject?.id]);

  const handleRunScan = async () => {
    if (!activeProject?.id) return;
    setScanning(true);
    setError('');
    try {
      await api.scanProject(activeProject.id);
      await onRefreshProjects();
      await loadFindings(activeProject.id);
    } catch (err) {
      setError(err.message || 'Scan failed.');
    } finally {
      setScanning(false);
    }
  };

  const filtered = findings.filter((f) => severityFilter === 'All' || f.severity === severityFilter);

  const handleCodeScan = () => {
    setCodeScanning(true);
    setCodeResults([]);
    setTimeout(() => {
      const results = [];
      if (/sk_live_/i.test(code)) results.push({ severity: 'Critical', title: 'Stripe API key detected', explanation: 'A live-format secret key is embedded directly in source code.' });
      if (/adminPassword|DemoAdmin/i.test(code)) results.push({ severity: 'Critical', title: 'Hard-coded password detected', explanation: 'A password is stored in source and may be exposed through repository access.' });
      if (/ghp_/i.test(code)) results.push({ severity: 'High', title: 'GitHub token detected', explanation: 'A personal access token pattern is visible and should be revoked.' });
      if (/password\s*:/i.test(code)) results.push({ severity: 'High', title: 'Database credential detected', explanation: 'A database password is embedded in configuration source.' });
      if (/Bearer\s+[A-Za-z0-9_-]+/i.test(code)) results.push({ severity: 'Medium', title: 'Authentication token detected', explanation: 'A bearer token is hard-coded in application source.' });
      setCodeResults(results);
      setCodeScanning(false);
    }, 1200);
  };

  return (
    <div>
      <div className="topbar">
        <div>
          <h1 className="page-title">Security Scanner</h1>
          <p className="page-subtitle">
            Detects API keys, passwords, tokens, and database credentials with automatic secret redaction
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            className="select"
            style={{ width: 220 }}
            value={activeProject?.id || ''}
            onChange={(e) => {
              const found = projects.find((p) => p.id === e.target.value);
              if (found) onSelectProject(found);
            }}
          >
            {projects.length === 0 && <option value="">No projects uploaded</option>}
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <button className="btn btn-primary" onClick={handleRunScan} disabled={!activeProject || scanning}>
            <Play size={16} />
            {scanning ? 'Scanning...' : 'Run Security Scan'}
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid-2" style={{ marginBottom: 22 }}>
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div>
              <h3 style={{ fontSize: 15 }}>Sample Code Editor</h3>
              <p style={{ color: '#94A3B8', fontSize: 12, marginTop: 4 }}>Fake credentials only — safe for demonstration</p>
            </div>
            <button className="btn btn-primary" onClick={handleCodeScan} disabled={codeScanning}>
              <Play size={15} /> {codeScanning ? 'Scanning...' : 'Scan Code'}
            </button>
          </div>
          <textarea
            className="input mono"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck="false"
            style={{ height: 330, resize: 'vertical', lineHeight: 1.55 }}
          />
        </div>

        <div className="glass-card">
          <h3 style={{ fontSize: 15, marginBottom: 12 }}>Code Scan Results</h3>
          {codeScanning ? (
            <div style={{ padding: 35, textAlign: 'center', color: '#00E5FF' }}>
              <ScanSearch size={34} style={{ marginBottom: 10 }} />
              <div>Analyzing credential patterns...</div>
              <div className="progress-track" style={{ marginTop: 16 }}>
                <div className="progress-fill scan-pulse" style={{ width: '70%' }} />
              </div>
            </div>
          ) : codeResults.length === 0 ? (
            <div style={{ padding: 35, textAlign: 'center', color: '#94A3B8', fontSize: 13 }}>
              Click <strong>Scan Code</strong> to inspect the sample editor.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {codeResults.map((result, index) => (
                <div key={index} style={{ padding: 12, borderRadius: 10, background: 'rgba(8,13,28,.55)', border: '1px solid rgba(148,163,184,.12)' }}>
                  <span className={`badge badge-${result.severity.toLowerCase()}`}>{result.severity}</span>
                  <h4 style={{ fontSize: 13.5, margin: '8px 0 5px' }}>{result.title}</h4>
                  <p style={{ color: '#94A3B8', fontSize: 12.5, lineHeight: 1.5 }}>{result.explanation}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {!activeProject ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: 40 }}>
          <ScanSearch size={40} color="#00E5FF" style={{ marginBottom: 12 }} />
          <h3>No Project Selected</h3>
          <p style={{ color: '#94A3B8', margin: '8px 0 18px', fontSize: 13.5 }}>
            Upload a project ZIP archive to start autonomous secret scanning.
          </p>
          <button className="btn btn-primary" onClick={() => onNavigate('upload')}>
            Upload Project
          </button>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
            {['All', 'Critical', 'High', 'Medium', 'Low'].map((sev) => (
              <button
                key={sev}
                className={`btn ${severityFilter === sev ? 'btn-primary' : 'btn-secondary'}`}
                style={{ padding: '7px 14px', fontSize: 12.5 }}
                onClick={() => setSeverityFilter(sev)}
              >
                {sev} (
                {sev === 'All'
                  ? findings.length
                  : findings.filter((f) => f.severity === sev).length}
                )
              </button>
            ))}
          </div>

          <div className="glass-card">
            {loading ? (
              <div>Loading scan findings...</div>
            ) : filtered.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 30, color: '#94A3B8' }}>
                <ShieldAlert size={32} color="#10B981" style={{ marginBottom: 10 }} />
                <div>
                  {findings.length === 0
                    ? 'No exposed secrets detected for this project yet. Click "Run Security Scan" to analyze.'
                    : 'No findings match the selected severity filter.'}
                </div>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="cyber-table">
                  <thead>
                    <tr>
                      <th>File</th>
                      <th>Line</th>
                      <th>Category</th>
                      <th>Severity</th>
                      <th>Redacted Secret</th>
                      <th>Recommended Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((f) => (
                      <tr key={f.id}>
                        <td className="mono" style={{ fontSize: 12, color: '#00E5FF' }}>
                          {f.file_path}
                        </td>
                        <td className="mono">{f.line_number}</td>
                        <td style={{ fontWeight: 600 }}>{f.category}</td>
                        <td>
                          <span className={`badge badge-${f.severity.toLowerCase()}`}>{f.severity}</span>
                        </td>
                        <td>
                          <code
                            style={{
                              background: 'rgba(255,77,109,0.12)',
                              color: '#FDA4AF',
                              padding: '3px 8px',
                              borderRadius: 6,
                              fontSize: 12,
                            }}
                          >
                            {f.redacted_value}
                          </code>
                        </td>
                        <td style={{ fontSize: 12.5, color: '#CBD5E1', maxWidth: 320 }}>{f.recommended_action}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
