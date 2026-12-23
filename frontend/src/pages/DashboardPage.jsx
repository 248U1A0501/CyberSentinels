import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FolderKanban,
  FolderUp,
  Info,
  KeyRound,
  ScanSearch,
  ShieldAlert,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import ScoreGauge from '../components/ScoreGauge';
import { api } from '../services/api';

export default function DashboardPage({ onNavigate, activeProject, onSelectProject }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getDashboard();
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return <div className="glass-card">Loading security telemetry...</div>;
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  const stats = data?.stats || {};
  const riskDist = (data?.risk_distribution || []).filter((d) => d.value > 0);
  const hasRiskData = riskDist.length > 0;

  return (
    <div>
      <div className="topbar">
        <div>
          <h1 className="page-title">Security Command Dashboard</h1>
          <p className="page-subtitle">
            Autonomous Secret Detection, Risk Scoring & Remediation Posture
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            className="btn btn-secondary"
            onClick={() => onNavigate(activeProject ? 'scanner' : 'upload')}
          >
            <ScanSearch size={16} /> Quick Scan
          </button>
          <button className="btn btn-primary" onClick={() => onNavigate('upload')}>
            <FolderUp size={16} /> Upload Project
          </button>
        </div>
      </div>

      {data?.is_demo_data && (
        <div className="alert alert-info">
          <Info size={18} />
          <span>
            <strong>Demo Sample Data:</strong> No real project has been scanned yet. Upload a ZIP project to replace sample metrics with live scan results.
          </span>
        </div>
      )}

      <div className="grid-stats">
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94A3B8', fontSize: 12.5 }}>
            <span>Total Projects Scanned</span>
            <FolderKanban size={17} color="#00E5FF" />
          </div>
          <div style={{ fontSize: 30, fontWeight: 800, marginTop: 10 }}>{stats.total_projects ?? 0}</div>
        </div>

        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94A3B8', fontSize: 12.5 }}>
            <span>Secrets Detected</span>
            <KeyRound size={17} color="#FF9F1C" />
          </div>
          <div style={{ fontSize: 30, fontWeight: 800, marginTop: 10 }}>{stats.secrets_detected ?? 0}</div>
        </div>

        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94A3B8', fontSize: 12.5 }}>
            <span>Critical Risks</span>
            <ShieldAlert size={17} color="#FF4D6D" />
          </div>
          <div style={{ fontSize: 30, fontWeight: 800, marginTop: 10, color: '#FF4D6D' }}>
            {stats.critical_risks ?? 0}
          </div>
        </div>

        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94A3B8', fontSize: 12.5 }}>
            <span>Resolved Issues</span>
            <CheckCircle2 size={17} color="#10B981" />
          </div>
          <div style={{ fontSize: 30, fontWeight: 800, marginTop: 10, color: '#34D399' }}>
            {stats.resolved_issues ?? 0}
          </div>
        </div>

        <div className="glass-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <ScoreGauge score={stats.security_score ?? 100} label="Security Score" size={118} />
        </div>
      </div>

      <div className="grid-2">
        <div className="glass-card">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>Risk Distribution</h3>
          <div style={{ width: '100%', height: 240 }}>
            {hasRiskData ? (
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={riskDist}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={88}
                    paddingAngle={4}
                  >
                    {riskDist.map((entry) => (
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
                Zero secret risks detected across scanned projects.
              </div>
            )}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 14, flexWrap: 'wrap', fontSize: 12 }}>
            {(data?.risk_distribution || []).map((item) => (
              <span key={item.name} style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#CBD5E1' }}>
                <span style={{ width: 9, height: 9, borderRadius: 99, background: item.color }} />
                {item.name}: {item.value}
              </span>
            ))}
          </div>
        </div>

        <div className="glass-card">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>Scan Activity & Findings</h3>
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={data?.scan_activity || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="day" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    background: '#0A1124',
                    border: '1px solid rgba(0,229,255,0.3)',
                    borderRadius: 10,
                  }}
                />
                <Bar dataKey="scans" name="Files / Scans" fill="#00E5FF" radius={[6, 6, 0, 0]} />
                <Bar dataKey="findings" name="Findings" fill="#8957FF" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="glass-card">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>Recent Security Alerts</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(data?.recent_alerts || []).length === 0 ? (
              <div style={{ color: '#94A3B8', fontSize: 13 }}>No active alerts.</div>
            ) : (
              (data?.recent_alerts || []).map((a) => (
                <div
                  key={a.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'rgba(8, 13, 28, 0.55)',
                    border: '1px solid rgba(148,163,184,0.1)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <AlertTriangle size={16} color={a.severity === 'Critical' ? '#FF4D6D' : '#FF9F1C'} />
                    <span style={{ fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {a.title}
                    </span>
                  </div>
                  <span className={`badge badge-${a.severity.toLowerCase()}`}>{a.severity}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="glass-card">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>Recent Project Scans</h3>
          <div className="table-wrap">
            <table className="cyber-table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Status</th>
                  <th>Findings</th>
                  <th>Score</th>
                </tr>
              </thead>
              <tbody>
                {(data?.recent_scans || []).map((p) => (
                  <tr
                    key={p.id}
                    style={{ cursor: !data?.is_demo_data ? 'pointer' : 'default' }}
                    onClick={() => {
                      if (!data?.is_demo_data) {
                        onSelectProject(p);
                        onNavigate('scanner');
                      }
                    }}
                  >
                    <td style={{ fontWeight: 600 }}>{p.name}</td>
                    <td>
                      <span className="badge badge-low">{p.status}</span>
                    </td>
                    <td>{p.findings_count ?? 0}</td>
                    <td style={{ fontWeight: 700, color: '#00E5FF' }}>{p.security_score ?? 100}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
