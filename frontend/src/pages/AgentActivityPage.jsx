import React, { useEffect, useState } from 'react';
import { ArrowRight, Bot, CheckCircle2, RefreshCw, ScanSearch, ShieldAlert, Wrench } from 'lucide-react';
import { api } from '../services/api';

const AGENT_ICONS = {
  'scanner-agent': ScanSearch,
  'risk-agent': ShieldAlert,
  'fix-agent': Wrench,
  'verification-agent': CheckCircle2,
};

const WORKFLOW_STEPS = [
  'Project Upload',
  'Scanner Agent',
  'Risk Analysis Agent',
  'Fix Suggestion Agent',
  'User Approval',
  'Verification Agent',
  'Final Report',
];

export default function AgentActivityPage() {
  const [agents, setAgents] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadActivity = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getAgentsActivity();
      setAgents(res.agents || []);
      setLogs(res.logs || []);
    } catch (err) {
      setError(err.message || 'Failed to load agent activity.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActivity();
  }, []);

  return (
    <div>
      <div className="topbar">
        <div>
          <h1 className="page-title">Agentic AI Activity</h1>
          <p className="page-subtitle">
            Real-time status, execution progress, and completed tasks of the four cooperating security agents
          </p>
        </div>
        <button className="btn btn-secondary" onClick={loadActivity} disabled={loading}>
          <RefreshCw size={15} /> Refresh State
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="glass-card" style={{ marginBottom: 22 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#94A3B8', marginBottom: 12 }}>
          Autonomous Security Pipeline
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {WORKFLOW_STEPS.map((step, i) => (
            <React.Fragment key={step}>
              <span className="badge badge-low" style={{ padding: '6px 12px', fontSize: 12 }}>
                {step}
              </span>
              {i < WORKFLOW_STEPS.length - 1 && <ArrowRight size={14} color="#64748B" />}
            </React.Fragment>
          ))}
        </div>
      </div>

      <div className="grid-2">
        {agents.map((ag) => {
          const Icon = AGENT_ICONS[ag.id] || Bot;
          const statusClass =
            ag.status === 'completed'
              ? 'badge-success'
              : ag.status === 'running'
              ? 'badge-low'
              : ag.status === 'awaiting_approval'
              ? 'badge-high'
              : 'badge-purple';

          return (
            <div key={ag.id} className="glass-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div className="brand-icon" style={{ width: 42, height: 42 }}>
                    <Icon size={20} />
                  </div>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 700 }}>{ag.name}</div>
                    <div style={{ fontSize: 12, color: '#94A3B8' }}>{ag.role}</div>
                  </div>
                </div>
                <span className={`badge ${statusClass}`}>{ag.status.replace('_', ' ')}</span>
              </div>

              <p style={{ fontSize: 13.5, color: '#CBD5E1', marginBottom: 14, lineHeight: 1.5 }}>
                {ag.task_description}
              </p>

              <div style={{ marginBottom: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#94A3B8', marginBottom: 6 }}>
                  <span>Execution Progress</span>
                  <span>{ag.progress}%</span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${ag.progress}%` }} />
                </div>
              </div>

              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#94A3B8', marginBottom: 6 }}>
                  Completed Tasks
                </div>
                {(ag.completed_tasks || []).length === 0 ? (
                  <div style={{ fontSize: 12.5, color: '#64748B' }}>No tasks completed yet.</div>
                ) : (
                  <ul style={{ paddingLeft: 18, fontSize: 12.5, color: '#CBD5E1', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {ag.completed_tasks.slice(0, 4).map((t, idx) => (
                      <li key={idx}>{t}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="glass-card">
        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Agent Execution Log</h3>
        {logs.length === 0 ? (
          <div style={{ color: '#94A3B8', fontSize: 13 }}>
            No agent execution logs yet. Upload and scan a project to trigger the pipeline.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {logs.map((log, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '8px 12px',
                  borderRadius: 8,
                  background: 'rgba(8, 13, 28, 0.55)',
                  fontSize: 12.5,
                }}
              >
                <span>
                  <strong style={{ color: '#00E5FF' }}>[{log.agent_id}]</strong> {log.message}
                </span>
                <span className="mono" style={{ color: '#64748B', fontSize: 11.5, flexShrink: 0 }}>
                  {new Date(log.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
