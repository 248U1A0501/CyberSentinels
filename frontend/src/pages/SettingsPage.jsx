import React, { useEffect, useState } from 'react';
import { LogOut, Server, Sparkles, User } from 'lucide-react';
import { api } from '../services/api';

export default function SettingsPage({ user, theme, onThemeChange, onLogout }) {
  const [status, setStatus] = useState(null);
  const [autoAnalyze, setAutoAnalyze] = useState(true);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getSettings()
      .then((res) => {
        setStatus(res.status);
        setAutoAnalyze(res.settings?.auto_analyze ?? true);
      })
      .catch((err) => setError(err.message || 'Unable to reach backend settings API.'));
  }, []);

  const handleSaveTheme = async (nextTheme) => {
    onThemeChange(nextTheme);
    setSavedMsg('');
    try {
      await api.updateSettings({ theme: nextTheme, auto_analyze: autoAnalyze });
      setSavedMsg('Preferences saved.');
    } catch (err) {
      setError(err.message || 'Failed to save preferences.');
    }
  };

  return (
    <div>
      <div className="topbar">
        <div>
          <h1 className="page-title">Settings & System Status</h1>
          <p className="page-subtitle">Profile, backend connectivity, Gemini AI & scanner engine diagnostics</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {savedMsg && <div className="alert alert-success">{savedMsg}</div>}

      <div className="grid-2">
        <div className="glass-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div className="brand-icon">
              <User size={20} />
            </div>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>User Profile</h3>
              <span className="badge badge-purple">Demo Session</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5 }}>
            <div>
              <span style={{ color: '#94A3B8' }}>Name:</span> <strong>{user?.full_name || 'Alex Mercer'}</strong>
            </div>
            <div>
              <span style={{ color: '#94A3B8' }}>Email:</span> <strong>{user?.email || 'demo@securecode.ai'}</strong>
            </div>
            <div>
              <span style={{ color: '#94A3B8' }}>Organization:</span>{' '}
              <strong>{user?.organization || 'Cyber Sentinels Demo Org'}</strong>
            </div>
          </div>

          <button className="btn btn-danger" style={{ marginTop: 20 }} onClick={onLogout}>
            <LogOut size={16} /> Logout
          </button>
        </div>

        <div className="glass-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
            <div className="brand-icon">
              <Server size={20} />
            </div>
            <h3 style={{ fontSize: 16, fontWeight: 700 }}>System & Engine Status</h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13.5 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#94A3B8' }}>Backend Connection</span>
              <span className="badge badge-success">{status?.backend || 'checking...'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#94A3B8' }}>Gemini API Status</span>
              <span className="badge badge-purple">
                <Sparkles size={12} /> {status?.gemini || 'checking...'}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#94A3B8' }}>Scanner Engine</span>
              <span className="badge badge-low">{status?.scanner || 'checking...'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#94A3B8' }}>Database</span>
              <span className="badge badge-medium">{status?.database || 'checking...'}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="glass-card" style={{ maxWidth: 520 }}>
        <h3 style={{ fontSize: 15.5, fontWeight: 700, marginBottom: 12 }}>Theme Preferences</h3>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            className={`btn ${theme === 'dark-cyber' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => handleSaveTheme('dark-cyber')}
          >
            Deep Navy Cyber
          </button>
          <button
            className={`btn ${theme === 'midnight-slate' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => handleSaveTheme('midnight-slate')}
          >
            Midnight Slate
          </button>
        </div>
      </div>
    </div>
  );
}
