import React, { useEffect, useState } from 'react';
import { RefreshCw, ShieldAlert, Sparkles } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import ScoreGauge from '../components/ScoreGauge';
import { api } from '../services/api';

const COLORS = {
  Critical: '#FF4D6D',
  High: '#FF9F1C',
  Medium: '#386BFF',
  Low: '#00E5FF',
};

export default function RiskAnalysisPage({ projects, activeProject, onSelectProject, onNavigate }) {
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadAnalysis = async (projId, refresh = false) => {
    if (!projId) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.getRiskAnalysis(projId, refresh);
      setAnalysis(res.analysis);
    } catch (err) {
      setError(err.message || 'Failed to load risk analysis.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeProject?.id) {
      loadAnalysis(activeProject.id, false);
    }
  }, [activeProject?.id]);

  const chartData = analysis
    ? Object.entries(analysis.severity_counts || {})
        .map(([name, value]) => ({ name, value, color: COLORS[name] || '#00E5FF' }))
        .filter((d) => d.value > 0)
    : [];

  return (
    <div>
      <div className="topbar">
        <div>
          <h1 className="page-title">AI Risk Analysis</h1>
          <p className="page-subtitle">
            Redacted-only AI & rule-based severity assessment, blast radius & recommendations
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
          <button
            className="btn btn-secondary"
            onClick={() => activeProject && loadAnalysis(activeProject.id, true)}
            disabled={!activeProject || loading}
          >
            <RefreshCw size={15} /> Re-Analyze
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {!activeProject ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: 40 }}>
          <ShieldAlert size={40} color="#00E5FF" style={{ marginBottom: 12 }} />
          <h3>Select or Upload a Project</h3>
          <button className="btn btn-primary" style={{ marginTop: 14 }} onClick={() => onNavigate('upload')}>
            Upload Project
          </button>
        </div>
      ) : loading ? (
        <div className="glass-card">Running Risk Analysis Agent...</div>
      ) : analysis ? (
        <>
          <div className="grid-stats">
            <div className="glass-card" style={{ display: 'flex', justifyContent: 'center' }}>
              <ScoreGauge score={analysis.overall_risk_score} label="Overall Risk Score" size={125} />
            </div>
            <div className="glass-card" style={{ display: 'flex', justifyContent: 'center' }}>
              <ScoreGauge score={analysis.security_score} label="Security Score" size={125} />
            </div>
            {['Critical', 'High', 'Medium', 'Low'].map((sev) => (
              <div className="glass-card" key={sev}>
                <div style={{ fontSize: 12.5, color: '#94A3B8' }}>{sev} Severity</div>
                <div style={{ fontSize: 32, fontWeight: 800, color: COLORS[sev], marginTop: 10 }}>
                  {analysis.severity_counts?.[sev] ?? 0}
                </div>
                <span className={`badge badge-${sev.toLowerCase()}`} style={{ marginTop: 8 }}>
                  {sev}
                </span>
              </div>
            ))}
          </div>

          <div className="grid-2">
            <div className="glass-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ fontSize: 15.5, fontWeight: 700 }}>Executive Summary</h3>
                <span className="badge badge-purple">
                  <Sparkles size={12} /> {analysis.ai_provider}
                </span>
              </div>
              <p style={{ color: '#CBD5E1', fontSize: 14, lineHeight: 1.65 }}>{analysis.executive_summary}</p>

              <h4 style={{ fontSize: 14, fontWeight: 700, marginTop: 18, marginBottom: 10 }}>
                Security Recommendations
              </h4>
              <ul style={{ paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 8, color: '#CBD5E1', fontSize: 13.5 }}>
                {(analysis.recommendations || []).map((rec, idx) => (
                  <li key={idx}>{rec}</li>
                ))}
              </ul>
            </div>

            <div className="glass-card">
              <h3 style={{ fontSize: 15.5, fontWeight: 700, marginBottom: 12 }}>Severity Distribution</h3>
              <div style={{ width: '100%', height: 240 }}>
                {chartData.length > 0 ? (
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={86}>
                        {chartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: '#0A1124',
                          border: '1px solid rgba(0,229,255,0.3)',
                          borderRadius: 10,
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94A3B8' }}>
                    No findings to chart.
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="glass-card">
            <h3 style={{ fontSize: 15.5, fontWeight: 700, marginBottom: 14 }}>Finding Explanations</h3>
            {(analysis.finding_explanations || []).length === 0 ? (
              <div style={{ color: '#94A3B8', fontSize: 13.5 }}>No findings to explain.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {analysis.finding_explanations.map((item) => (
                  <div
                    key={item.finding_id}
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      background: 'rgba(8, 13, 28, 0.58)',
                      border: '1px solid rgba(148,163,184,0.12)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
                      <span style={{ fontWeight: 700, fontSize: 14 }}>
                        {item.category} — <code style={{ color: '#00E5FF' }}>{item.file_path}:{item.line_number}</code>
                      </span>
                      <span className={`badge badge-${item.severity.toLowerCase()}`}>{item.severity}</span>
                    </div>
                    <p style={{ fontSize: 13.5, color: '#CBD5E1', lineHeight: 1.55 }}>{item.explanation}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
