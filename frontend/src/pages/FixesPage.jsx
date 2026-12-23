import React, { useEffect, useState } from 'react';
import { Check, ShieldCheck, Wrench, X } from 'lucide-react';
import { api } from '../services/api';
import { sampleCode } from '../data/mockData';

export default function FixesPage({ projects, activeProject, onSelectProject, onNavigate }) {
  const [fixes, setFixes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [demoCode, setDemoCode] = useState(sampleCode);
  const [demoFixed, setDemoFixed] = useState(false);

  const loadFixes = async (projId) => {
    if (!projId) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.getFixes(projId);
      setFixes(res.fixes || []);
    } catch (err) {
      setError(err.message || 'Failed to load fix suggestions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeProject?.id) {
      loadFixes(activeProject.id);
    }
  }, [activeProject?.id]);

  const handleApprove = async (fixId) => {
    setBusyId(fixId);
    setError('');
    setMessage('');
    try {
      const res = await api.approveFix(activeProject.id, fixId);
      setMessage(res.message || 'Fix approved and applied with backup.');
      await loadFixes(activeProject.id);
    } catch (err) {
      setError(err.message || 'Failed to apply fix.');
    } finally {
      setBusyId('');
    }
  };

  const handleReject = async (fixId) => {
    setBusyId(fixId);
    setError('');
    setMessage('');
    try {
      const res = await api.rejectFix(activeProject.id, fixId);
      setMessage(res.message || 'Fix rejected.');
      await loadFixes(activeProject.id);
    } catch (err) {
      setError(err.message || 'Failed to reject fix.');
    } finally {
      setBusyId('');
    }
  };

  const handleApplyDemoFix = () => {
    if (!window.confirm('Apply the simulated secure fix? This changes demo code only.')) return;
    setDemoCode((current) =>
      current
        .replace(/const stripeKey = ".*?";/, 'const stripeKey = process.env.STRIPE_SECRET_KEY;')
        .replace(/const adminPassword = ".*?";/, 'const adminPassword = process.env.ADMIN_PASSWORD;')
        .replace(/const githubToken = ".*?";/, 'const githubToken = process.env.GITHUB_TOKEN;')
        .replace(/password: ".*?"/, 'password: process.env.DB_PASSWORD')
    );
    setDemoFixed(true);
    setMessage('Simulated fix applied. Fake credentials were replaced with environment variable references.');
  };

  return (
    <div>
      <div className="topbar">
        <div>
          <h1 className="page-title">AI Fix Suggestions</h1>
          <p className="page-subtitle">
            Human-in-the-loop remediation: files are backed up before applying approved changes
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
          {activeProject && (
            <button className="btn btn-primary" onClick={() => onNavigate('verification')}>
              <ShieldCheck size={16} /> Proceed to Verification
            </button>
          )}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="glass-card" style={{ marginBottom: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
          <div>
            <h3 style={{ fontSize: 15 }}>Simulated Secure Fix</h3>
            <p style={{ color: '#94A3B8', fontSize: 12.5, marginTop: 4 }}>Confirmation is required; only demo code is changed</p>
          </div>
          <button className="btn btn-success" onClick={handleApplyDemoFix} disabled={demoFixed}>
            <Wrench size={15} /> {demoFixed ? 'Demo Fix Applied' : 'Apply Simulated Fix'}
          </button>
        </div>
        <textarea
          className="input mono"
          value={demoCode}
          readOnly
          style={{ height: 250, resize: 'vertical', lineHeight: 1.55 }}
        />
      </div>

      {!activeProject ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: 40 }}>
          <Wrench size={40} color="#00E5FF" style={{ marginBottom: 12 }} />
          <h3>No Project Selected</h3>
          <button className="btn btn-primary" style={{ marginTop: 14 }} onClick={() => onNavigate('upload')}>
            Upload Project
          </button>
        </div>
      ) : loading ? (
        <div className="glass-card">Loading fix proposals...</div>
      ) : fixes.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: 36, color: '#94A3B8' }}>
          No fix suggestions generated for this project. Run a security scan first if not yet scanned.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {fixes.map((fx) => (
            <div key={fx.id} className="glass-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 12 }}>
                <div>
                  <span style={{ fontSize: 16, fontWeight: 700 }}>{fx.category}</span>
                  <div className="mono" style={{ fontSize: 12.5, color: '#00E5FF', marginTop: 3 }}>
                    {fx.file_path}:{fx.line_number} → env: {fx.env_var_name}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span className={`badge badge-${fx.severity.toLowerCase()}`}>{fx.severity}</span>
                  <span
                    className={`badge ${
                      fx.status === 'approved'
                        ? 'badge-success'
                        : fx.status === 'rejected'
                        ? 'badge-critical'
                        : 'badge-purple'
                    }`}
                  >
                    {fx.status.toUpperCase()}
                  </span>
                </div>
              </div>

              <div style={{ fontSize: 13.5, color: '#CBD5E1', marginBottom: 10 }}>
                <strong style={{ color: '#F8FAFC' }}>Why it matters:</strong> {fx.why_it_matters}
              </div>
              <div style={{ fontSize: 13.5, color: '#CBD5E1', marginBottom: 14 }}>
                <strong style={{ color: '#F8FAFC' }}>Recommended solution:</strong> {fx.recommended_solution}
              </div>

              <div className="grid-2" style={{ marginBottom: 12 }}>
                <div>
                  <div style={{ fontSize: 12, color: '#FDA4AF', fontWeight: 600, marginBottom: 6 }}>
                    Before (Unsafe Placeholder Example)
                  </div>
                  <pre className="code-block code-before">{fx.before_code}</pre>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: '#6EE7B7', fontWeight: 600, marginBottom: 6 }}>
                    After (Safe Environment Variable Lookup)
                  </div>
                  <pre className="code-block code-after">{fx.after_code}</pre>
                </div>
              </div>

              <div className="grid-2" style={{ marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: 11.5, color: '#94A3B8', marginBottom: 4 }}>.env.example addition</div>
                  <pre className="code-block">{fx.env_example_addition}</pre>
                </div>
                <div>
                  <div style={{ fontSize: 11.5, color: '#94A3B8', marginBottom: 4 }}>.gitignore protection</div>
                  <pre className="code-block">{fx.gitignore_addition}</pre>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                {fx.status === 'pending' ? (
                  <>
                    <button
                      className="btn btn-danger"
                      disabled={busyId === fx.id}
                      onClick={() => handleReject(fx.id)}
                    >
                      <X size={15} /> Reject Fix
                    </button>
                    <button
                      className="btn btn-success"
                      disabled={busyId === fx.id}
                      onClick={() => handleApprove(fx.id)}
                    >
                      <Check size={15} /> {busyId === fx.id ? 'Applying...' : 'Approve Fix'}
                    </button>
                  </>
                ) : (
                  <span style={{ fontSize: 12.5, color: '#94A3B8' }}>
                    {fx.status === 'approved'
                      ? `Applied safely (backup created at ${fx.applied_at || 'server'}).`
                      : 'Rejected by user — source file untouched.'}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
