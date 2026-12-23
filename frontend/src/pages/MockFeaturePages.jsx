import React, { useState } from 'react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  KeyRound,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { projects, riskData, scanHistory } from '../data/mockData';
import { mockGuardianAnswer } from '../services/api';

const severityClass = (severity) => `badge badge-${severity.toLowerCase()}`;

export function MockProjectsPage({ onNavigate }) {
  const [query, setQuery] = useState('');
  const filtered = projects.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()));
  return (
    <div>
      <div className="topbar"><div><h1 className="page-title">Mock Projects</h1><p className="page-subtitle">Realistic sample projects with consistent demo security data</p></div></div>
      <div className="glass-card" style={{ marginBottom: 18 }}>
        <div style={{ position: 'relative', maxWidth: 360 }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: 12, color: '#64748B' }} />
          <input className="input" style={{ paddingLeft: 38 }} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search projects..." />
        </div>
      </div>
      <div className="grid-3">
        {filtered.map((p) => (
          <div className="glass-card" key={p.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="brand-icon" style={{ width: 42, height: 42 }}>{p.name.charAt(0)}</div>
              <span className={severityClass(p.riskStatus)}>{p.riskStatus} Risk</span>
            </div>
            <h3 style={{ marginTop: 14, fontSize: 16 }}>{p.name}</h3>
            <p style={{ color: '#94A3B8', fontSize: 12.5, marginTop: 5 }}>Developer: {p.developer}</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94A3B8', fontSize: 11.5, margin: '16px 0' }}>
              <span>Scanned {p.scanDate}</span><span>{p.files} files</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: 11, borderRadius: 10, background: 'rgba(8,13,28,.55)' }}>
              <span style={{ color: '#94A3B8', fontSize: 12 }}>Security Score</span>
              <strong style={{ color: '#00E5FF' }}>{p.securityScore}/100</strong>
            </div>
            <button className="btn btn-secondary" style={{ width: '100%', marginTop: 13, justifyContent: 'center' }} onClick={() => onNavigate('scanner')}>
              Open Demo Scan <ArrowRight size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function GuardianPage() {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([
    { role: 'assistant', text: 'Hello, I am the SecureCode Guardian. Ask me about code security, exposed API keys, password protection, vulnerability prevention, or secure coding practices.' },
  ]);
  const ask = (text = question) => {
    if (!text.trim()) return;
    setMessages((current) => [
      ...current,
      { role: 'user', text },
      { role: 'assistant', text: mockGuardianAnswer(text) },
    ]);
    setQuestion('');
  };
  const suggestions = [
    'How do I protect exposed API keys?',
    'How should passwords be protected?',
    'How can I prevent vulnerabilities?',
    'What are secure coding practices?',
  ];
  return (
    <div>
      <div className="topbar"><div><h1 className="page-title">AI Security Guardian</h1><p className="page-subtitle">Predefined local assistant — no external AI service required</p></div></div>
      <div className="grid-2" style={{ gridTemplateColumns: 'minmax(0, 1fr) 290px' }}>
        <div className="glass-card">
          <div style={{ height: 480, overflowY: 'auto', padding: 4 }}>
            {messages.map((m, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start', gap: 9, marginBottom: 14 }}>
                {m.role === 'assistant' && <div className="brand-icon" style={{ width: 34, height: 34 }}><Bot size={17} /></div>}
                <p style={{ maxWidth: '78%', padding: 12, borderRadius: 11, background: m.role === 'user' ? 'rgba(56,107,255,.22)' : 'rgba(8,13,28,.65)', border: '1px solid rgba(148,163,184,.14)', fontSize: 13, lineHeight: 1.55 }}>{m.text}</p>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <input className="input" value={question} onChange={(e) => setQuestion(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ask()} placeholder="Ask a security question..." />
            <button className="btn btn-primary" onClick={() => ask()}><ArrowRight size={15} /></button>
          </div>
        </div>
        <div className="glass-card">
          <h3 style={{ fontSize: 15, marginBottom: 12 }}><Sparkles size={15} style={{ marginRight: 7, verticalAlign: 'middle', color: '#8957FF' }} />Suggested questions</h3>
          {suggestions.map((s) => <button key={s} className="btn btn-secondary" style={{ width: '100%', marginBottom: 9, justifyContent: 'space-between', textAlign: 'left' }} onClick={() => ask(s)}>{s}<ArrowRight size={14} /></button>)}
        </div>
      </div>
    </div>
  );
}

export function HeatmapPage() {
  const rows = [
    ['Authentication', 3, 2, 1, 0], ['Secrets', 4, 3, 2, 1], ['Data Storage', 2, 4, 3, 1],
    ['Authorization', 1, 3, 4, 2], ['Dependencies', 0, 2, 3, 3], ['Configuration', 1, 2, 2, 4],
  ];
  const colors = ['rgba(100,116,139,.18)', 'rgba(0,229,255,.22)', 'rgba(56,107,255,.35)', 'rgba(255,159,28,.48)', 'rgba(255,77,109,.58)'];
  return (
    <div>
      <div className="topbar"><div><h1 className="page-title">Risk Heatmap</h1><p className="page-subtitle">Visual risk concentration across security domains</p></div></div>
      <div className="glass-card" style={{ maxWidth: 900 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '150px repeat(4,1fr)', gap: 8, marginBottom: 8 }}>
          <span /><strong style={{ textAlign: 'center', fontSize: 11, color: '#94A3B8' }}>Critical</strong><strong style={{ textAlign: 'center', fontSize: 11, color: '#94A3B8' }}>High</strong><strong style={{ textAlign: 'center', fontSize: 11, color: '#94A3B8' }}>Medium</strong><strong style={{ textAlign: 'center', fontSize: 11, color: '#94A3B8' }}>Low</strong>
        </div>
        {rows.map((row) => (
          <div key={row[0]} style={{ display: 'grid', gridTemplateColumns: '150px repeat(4,1fr)', gap: 8, marginBottom: 8 }}>
            <strong style={{ alignSelf: 'center', fontSize: 12 }}>{row[0]}</strong>
            {row.slice(1).map((n, i) => <div key={i} style={{ height: 52, borderRadius: 8, background: colors[n], display: 'grid', placeItems: 'center', fontWeight: 800, color: n > 2 ? '#fff' : '#CBD5E1' }}>{n}</div>)}
          </div>
        ))}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 14, marginTop: 18, flexWrap: 'wrap' }}>
          {riskData.map((r) => <span key={r.name} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#CBD5E1' }}><i style={{ width: 9, height: 9, borderRadius: 99, background: r.color }} />{r.name}: {r.value}</span>)}
        </div>
      </div>
    </div>
  );
}

export function AttackPathPage() {
  const nodes = [
    { icon: KeyRound, title: 'Exposed credential', text: 'A fake API key is accidentally committed.' },
    { icon: Search, title: 'Credential discovery', text: 'A repository reader notices the secret.' },
    { icon: ShieldAlert, title: 'Unauthorized access', text: 'The credential is used against a demo service.' },
    { icon: Zap, title: 'Potential impact', text: 'Data access or account abuse becomes possible.' },
  ];
  return (
    <div>
      <div className="topbar"><div><h1 className="page-title">Attack Path Visualization</h1><p className="page-subtitle">Safe educational flow — no real attack is performed</p></div></div>
      <div className="alert alert-info"><ShieldCheck size={18} /><span>This visualization uses fictional credentials and simulated outcomes only.</span></div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, flexWrap: 'wrap', margin: '36px 0' }}>
        {nodes.map((n, i) => {
          const Icon = n.icon;
          return (
            <React.Fragment key={n.title}>
              <div className="glass-card" style={{ width: 210, textAlign: 'center' }}>
                <div className="brand-icon" style={{ margin: '0 auto 12px', color: i === 3 ? '#FF4D6D' : '#00E5FF' }}><Icon size={21} /></div>
                <h3 style={{ fontSize: 14 }}>{n.title}</h3><p style={{ color: '#94A3B8', fontSize: 11.5, lineHeight: 1.5, marginTop: 7 }}>{n.text}</p>
              </div>
              {i < nodes.length - 1 && <ArrowRight size={24} color="#00E5FF" />}
            </React.Fragment>
          );
        })}
      </div>
      <div className="glass-card"><h3 style={{ fontSize: 15, marginBottom: 12 }}><ShieldCheck size={17} style={{ color: '#10B981', verticalAlign: 'middle', marginRight: 7 }} />Where to break the path</h3><div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10 }}>{['Secret scanning', 'Immediate revocation', 'Least privilege', 'Runtime monitoring'].map((x, i) => <div key={x} style={{ padding: 12, background: 'rgba(8,13,28,.55)', borderRadius: 10, fontSize: 12 }}><strong style={{ color: '#00E5FF' }}>{i + 1}.</strong> {x}</div>)}</div></div>
    </div>
  );
}

export function HistoryPage() {
  const [filter, setFilter] = useState('');
  const rows = scanHistory.filter((s) => s.project.toLowerCase().includes(filter.toLowerCase()));
  return (
    <div>
      <div className="topbar"><div><h1 className="page-title">Scan History</h1><p className="page-subtitle">Previous mock scans with status and results</p></div></div>
      <div className="glass-card" style={{ marginBottom: 18 }}>
        <div style={{ position: 'relative', maxWidth: 360 }}><Search size={16} style={{ position: 'absolute', left: 12, top: 12, color: '#64748B' }} /><input className="input" style={{ paddingLeft: 38 }} value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter project name..." /></div>
      </div>
      <div className="glass-card table-wrap"><table className="cyber-table"><thead><tr><th>Project</th><th>Scan Date</th><th>Status</th><th>Results</th><th>Security Score</th></tr></thead><tbody>{rows.map((r) => <tr key={r.id}><td>{r.project}</td><td>{r.date}</td><td><span className="badge badge-success"><CheckCircle2 size={12} /> {r.status}</span></td><td>{r.result}</td><td style={{ color: '#00E5FF', fontWeight: 700 }}>{r.score}</td></tr>)}</tbody></table></div>
    </div>
  );
}
