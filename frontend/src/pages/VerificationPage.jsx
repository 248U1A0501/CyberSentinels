import React, { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, ShieldAlert } from 'lucide-react';
import ScoreGauge from '../components/ScoreGauge';
import { api } from '../services/api';

export default function VerificationPage({ projects, activeProject, onSelectProject, onRefreshProjects, onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');

  const loadVerification = async (projId) => {
    if (!projId) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.getVerification(projId);
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load verification status.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeProject?.id) {
      loadVerification(activeProject.id);
    }
  }, [activeProject?.id]);

  const handleVerifyAgain = async () => {
    if (!activeProject?.id) return;
    setVerifying(true);
    setError('');
    try {
      await api.verifyProject(activeProject.id);
      await onRefreshProjects();
      await loadVerification(activeProject.id);
    } catch (err) {
      setError(err.message || 'Verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  const v = data?.verification;
  const prevFindings = data?.previous_findings || [];
  const approvedFixes = data?.approved_fixes || [];

  return (
    <div>
      <div className="topbar">
        <div>
          <h1 className="page-title">Post-Fix Verification</h1>
          <p className="page-subtitle">
            Verification Agent re-scans the project to confirm approved remediations resolved all exposures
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

          <button className="btn btn-primary" onClick={handleVerifyAgain} disabled={!activeProject || verifying}>
            <RefreshCw size={15} /> {verifying ? 'Verifying...' : 'Verify Again'}
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {!activeProject ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: 40 }}>
          <CheckCircle2 size={40} color="#00E5FF" style={{ marginBottom: 12 }} />
          <h3>No Project Selected</h3>
          <button className="btn btn-primary" style={{ marginTop: 14 }} onClick={() => onNavigate('upload')}>
            Upload Project
          </button>
        </div>
      ) : loading ? (
        <div className="glass-card">Loading verification status...</div>
      ) : (
        <>
          <div className="grid-stats">
            <div className="glass-card">
              <div style={{ fontSize: 12.5, color: '#94A3B8' }}>Project Name</div>
              <div style={{ fontSize: 18, fontWeight: 700, marginTop: 10 }}>{activeProject.name}</div>
            </div>
            <div className="glass-card">
              <div style={{ fontSize: 12.5, color: '#94A3B8' }}>Previous Findings</div>
              <div style={{ fontSize: 30, fontWeight: 800, marginTop: 8 }}>{prevFindings.length}</div>
            </div>
            <div className="glass-card">
              <div style={{ fontSize: 12.5, color: '#94A3B8' }}>Approved Fixes</div>
              <div style={{ fontSize: 30, fontWeight: 800, marginTop: 8, color: '#00E5FF' }}>
                {approvedFixes.length}
              </div>
            </div>
            <div className="glass-card">
              <div style={{ fontSize: 12.5, color: '#94A3B8' }}>Resolved Issues</div>
              <div style={{ fontSize: 30, fontWeight: 800, marginTop: 8, color: '#34D399' }}>
                {v ? v.resolved_count : 0}
              </div>
            </div>
            <div className="glass-card" style={{ display: 'flex', justifyContent: 'center' }}>
              <ScoreGauge
                score={v ? v.final_security_score : activeProject.security_score ?? 100}
                label="Final Security Score"
                size={118}
              />
            </div>
          </div>

          <div className="glass-card" style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8 }}>
              <span>Verification Progress</span>
              <span>{v ? `${v.verification_progress}% (${v.status.replace('_', ' ')})` : 'Not run yet — click Verify Again'}</span>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${v ? v.verification_progress : 0}%` }} />
            </div>
          </div>

          {v && (
            <div className="grid-2">
              <div className="glass-card">
                <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12, color: '#34D399' }}>
                  Resolved Issues ({v.resolved_count})
                </h3>
                {v.resolved_findings.length === 0 ? (
                  <div style={{ color: '#94A3B8', fontSize: 13 }}>No issues resolved yet.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {v.resolved_findings.map((rf) => (
                      <div
                        key={rf.id}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 10,
                          background: 'rgba(16, 185, 129, 0.08)',
                          border: '1px solid rgba(16, 185, 129, 0.25)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 13,
                        }}
                      >
                        <span>
                          {rf.category} — <code className="mono">{rf.file_path}:{rf.line_number}</code>
                        </span>
                        <span className="badge badge-success">Resolved</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="glass-card">
                <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12, color: '#FF9F1C' }}>
                  Remaining Issues ({v.remaining_count})
                </h3>
                {v.remaining_findings.length === 0 ? (
                  <div style={{ color: '#34D399', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <CheckCircle2 size={16} /> All detected secret exposures have been resolved!
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {v.remaining_findings.map((rem) => (
                      <div
                        key={rem.id}
                        style={{
                          padding: '10px 12px',
                          borderRadius: 10,
                          background: 'rgba(255, 77, 109, 0.08)',
                          border: '1px solid rgba(255, 77, 109, 0.25)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 13,
                        }}
                      >
                        <span>
                          <ShieldAlert size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                          {rem.category} — <code className="mono">{rem.file_path}:{rem.line_number}</code>
                        </span>
                        <span className={`badge badge-${rem.severity.toLowerCase()}`}>{rem.severity}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
