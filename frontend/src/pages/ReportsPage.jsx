import React, { useEffect, useState } from 'react';
import { Download, FileBarChart2, FileSpreadsheet, FileText } from 'lucide-react';
import { api } from '../services/api';

export default function ReportsPage({ projects, activeProject, onSelectProject, onNavigate }) {
  const [summary, setSummary] = useState(null);
  const [downloading, setDownloading] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!activeProject?.id) return;
    setError('');
    Promise.all([
      api.getFindings(activeProject.id),
      api.getRiskAnalysis(activeProject.id),
      api.getVerification(activeProject.id),
    ])
      .then(([fRes, rRes, vRes]) => {
        setSummary({
          findingsCount: (fRes.findings || []).length,
          analysis: rRes.analysis,
          verification: vRes.verification,
          approvedFixesCount: (vRes.approved_fixes || []).length,
        });
      })
      .catch((err) => setError(err.message || 'Failed to load report preview.'));
  }, [activeProject?.id]);

  const handleDownload = async (format) => {
    if (!activeProject?.id) return;
    setDownloading(format);
    setError('');
    try {
      await api.downloadReport(activeProject.id, format);
    } catch (err) {
      setError(err.message || 'Report download failed.');
    } finally {
      setDownloading('');
    }
  };

  return (
    <div>
      <div className="topbar">
        <div>
          <h1 className="page-title">Security Reports</h1>
          <p className="page-subtitle">
            Export audit-ready PDF & CSV compliance reports (all secrets permanently redacted)
          </p>
        </div>

        <select
          className="select"
          style={{ width: 240 }}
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
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {!activeProject ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: 40 }}>
          <FileBarChart2 size={40} color="#00E5FF" style={{ marginBottom: 12 }} />
          <h3>No Project Selected</h3>
          <button className="btn btn-primary" style={{ marginTop: 14 }} onClick={() => onNavigate('upload')}>
            Upload Project
          </button>
        </div>
      ) : (
        <div className="glass-card" style={{ maxWidth: 820 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 14 }}>
            Report Preview — {activeProject.name}
          </h3>

          <div className="grid-stats" style={{ marginBottom: 18 }}>
            <div style={{ padding: 12, borderRadius: 10, background: 'rgba(8,13,28,0.6)' }}>
              <div style={{ fontSize: 12, color: '#94A3B8' }}>Total Findings</div>
              <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>{summary?.findingsCount ?? 0}</div>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: 'rgba(8,13,28,0.6)' }}>
              <div style={{ fontSize: 12, color: '#94A3B8' }}>Approved Fixes</div>
              <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4, color: '#00E5FF' }}>
                {summary?.approvedFixesCount ?? 0}
              </div>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: 'rgba(8,13,28,0.6)' }}>
              <div style={{ fontSize: 12, color: '#94A3B8' }}>Security Score</div>
              <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4, color: '#34D399' }}>
                {summary?.verification?.final_security_score ?? summary?.analysis?.security_score ?? activeProject.security_score ?? 100}
                /100
              </div>
            </div>
            <div style={{ padding: 12, borderRadius: 10, background: 'rgba(8,13,28,0.6)' }}>
              <div style={{ fontSize: 12, color: '#94A3B8' }}>Verification</div>
              <div style={{ fontSize: 14, fontWeight: 700, marginTop: 8 }}>
                {summary?.verification?.status?.replace('_', ' ') || 'Pending'}
              </div>
            </div>
          </div>

          <p style={{ fontSize: 13.5, color: '#94A3B8', marginBottom: 20 }}>
            Reports include project metadata, scan date, severity distribution, recommendations, approved fixes, verification results, and security score. Actual secret values are never included.
          </p>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button
              className="btn btn-primary"
              disabled={downloading === 'pdf'}
              onClick={() => handleDownload('pdf')}
            >
              <FileText size={16} />
              <Download size={14} />
              {downloading === 'pdf' ? 'Generating PDF...' : 'Download PDF Report'}
            </button>

            <button
              className="btn btn-secondary"
              disabled={downloading === 'csv'}
              onClick={() => handleDownload('csv')}
            >
              <FileSpreadsheet size={16} />
              <Download size={14} />
              {downloading === 'csv' ? 'Generating CSV...' : 'Download CSV Report'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
