import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  Download,
  FileText,
  KeyRound,
  Lock,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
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
import {
  activityData,
  dashboardMetrics,
  defaultGuardianAnswer,
  guardianResponses,
  projects,
  riskData,
  sampleCode,
  scanHistory,
  vulnerabilities,
} from '../data/mockData';

const severityClass = (severity) => `severity severity-${severity.toLowerCase()}`;

function PageHeader({ title, subtitle, action }) {
  return (
    <div className="demo-page-header">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

function MetricCard({ label, value, icon: Icon, tone = 'cyan' }) {
  return (
    <div className="demo-card metric-card">
      <div className={`metric-icon ${tone}`}><Icon size={19} /></div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </div>
  );
}

export function DashboardPage({ onNavigate }) {
  const recent = scanHistory.slice(0, 5);
  return (
    <div>
      <PageHeader
        title="Security Command Dashboard"
        subtitle="Live demo telemetry · All data is simulated"
        action={<button className="demo-btn primary" onClick={() => onNavigate('scanner')}><Play size={15} /> Run Demo Scan</button>}
      />
      <div className="demo-banner"><Sparkles size={16} /> Demo Mode — No backend, database, or paid AI API required.</div>
      <div className="metric-grid">
        <MetricCard label="Total projects" value={dashboardMetrics.totalProjects} icon={FileText} />
        <MetricCard label="Projects scanned" value={dashboardMetrics.projectsScanned} icon={Search} tone="purple" />
        <MetricCard label="Critical vulnerabilities" value={dashboardMetrics.critical} icon={ShieldAlert} tone="red" />
        <MetricCard label="High-risk issues" value={dashboardMetrics.high} icon={AlertTriangle} tone="orange" />
        <MetricCard label="Medium-risk issues" value={dashboardMetrics.medium} icon={ShieldCheck} tone="blue" />
        <MetricCard label="Security score" value={`${dashboardMetrics.securityScore}/100`} icon={CheckCircle2} tone="green" />
      </div>
      <div className="demo-grid two">
        <div className="demo-card chart-card">
          <h3>Risk distribution</h3>
          <div className="chart-wrap">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={riskData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={92} paddingAngle={4}>
                  {riskData.map((item) => <Cell key={item.name} fill={item.color} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#0A1124', border: '1px solid #28415f', borderRadius: 10 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="legend">{riskData.map((x) => <span key={x.name}><i style={{ background: x.color }} />{x.name} {x.value}</span>)}</div>
        </div>
        <div className="demo-card chart-card">
          <h3>Weekly scan activity</h3>
          <div className="chart-wrap">
            <ResponsiveContainer>
              <BarChart data={activityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#20324c" />
                <XAxis dataKey="day" stroke="#8291a9" />
                <YAxis stroke="#8291a9" />
                <Tooltip contentStyle={{ background: '#0A1124', border: '1px solid #28415f', borderRadius: 10 }} />
                <Bar dataKey="scans" fill="#00E5FF" radius={[5, 5, 0, 0]} />
                <Bar dataKey="findings" fill="#8957FF" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      <div className="demo-card">
        <div className="card-title-row"><h3>Recent scan activity</h3><button className="text-btn" onClick={() => onNavigate('history')}>View history <ArrowRight size={14} /></button></div>
        <div className="demo-table-wrap"><table className="demo-table"><thead><tr><th>Project</th><th>Date</th><th>Status</th><th>Result</th><th>Score</th></tr></thead><tbody>
          {recent.map((s) => <tr key={s.id}><td>{s.project}</td><td>{s.date}</td><td><span className="status-pill"><CheckCircle2 size={12} /> {s.status}</span></td><td>{s.result}</td><td className="score">{s.score}</td></tr>)}
        </tbody></table></div>
      </div>
    </div>
  );
}

export function ProjectsPage({ onNavigate }) {
  const [query, setQuery] = useState('');
  const filtered = projects.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()));
  return (
    <div>
      <PageHeader title="Mock Projects" subtitle="Six realistic sample projects with consistent demo security data" />
      <div className="demo-toolbar"><div className="search-box"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search projects..." /></div></div>
      <div className="project-grid">
        {filtered.map((p) => <div className="demo-card project-card" key={p.id}>
          <div className="project-top"><div className="project-logo">{p.name.charAt(0)}</div><span className={severityClass(p.riskStatus)}>{p.riskStatus} risk</span></div>
          <h3>{p.name}</h3><p>Developer: {p.developer}</p>
          <div className="project-meta"><span>Scanned {p.scanDate}</span><span>{p.files} files</span></div>
          <div className="project-score"><span>Security score</span><strong>{p.securityScore}/100</strong></div>
          <button className="demo-btn secondary" onClick={() => onNavigate('scanner')}>Open demo scan <ArrowRight size={14} /></button>
        </div>)}
      </div>
    </div>
  );
}

export function ScannerPage() {
  const [code, setCode] = useState(sampleCode);
  const [scanning, setScanning] = useState(false);
  const [results, setResults] = useState([]);
  const runScan = () => {
    setScanning(true);
    setResults([]);
    setTimeout(() => {
      const found = [];
      if (/sk_live_/i.test(code)) found.push({ severity: 'Critical', title: 'Stripe API key detected', explanation: 'A live-format secret key is embedded directly in source code.' });
      if (/adminPassword|password\s*=|DemoAdmin/i.test(code)) found.push({ severity: 'Critical', title: 'Hard-coded password detected', explanation: 'A password is stored in source and could be exposed through repository access.' });
      if (/ghp_/i.test(code)) found.push({ severity: 'High', title: 'GitHub token detected', explanation: 'A personal access token pattern is visible and should be revoked.' });
      if (/password\s*:/i.test(code)) found.push({ severity: 'High', title: 'Database credential detected', explanation: 'A database password is embedded in configuration source.' });
      if (/Bearer\s+[A-Za-z0-9_-]+/i.test(code)) found.push({ severity: 'Medium', title: 'Authentication token detected', explanation: 'A bearer token is hard-coded in application source.' });
      setResults(found);
      setScanning(false);
    }, 1500);
  };
  return (
    <div>
      <PageHeader title="AI Code Scanner" subtitle="Paste demo code and detect fake credentials safely" action={<button className="demo-btn primary" onClick={runScan} disabled={scanning}><Play size={15} /> {scanning ? 'Scanning...' : 'Scan Code'}</button>} />
      <div className="scanner-layout">
        <div className="demo-card editor-card"><div className="editor-top"><span>demo-config.js</span><span><i /> Demo code</span></div><textarea value={code} onChange={(e) => setCode(e.target.value)} spellCheck="false" /></div>
        <div className="demo-card scan-results">
          <h3>Scan results</h3>
          {scanning && <div className="scan-animation"><div className="scan-line" /><p>Analyzing patterns and credential entropy...</p></div>}
          {!scanning && results.length === 0 && <div className="empty-state"><ShieldCheck size={36} /><p>Run the demo scan to inspect the sample code.</p></div>}
          {!scanning && results.map((r, i) => <div className="finding" key={i}><span className={severityClass(r.severity)}>{r.severity}</span><h4>{r.title}</h4><p>{r.explanation}</p></div>)}
        </div>
      </div>
    </div>
  );
}

export function GuardianPage() {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([{ role: 'assistant', text: 'Hello, I’m the SecureCode Guardian. Ask me about code security, exposed keys, passwords, or secure coding.' }]);
  const ask = (text = question) => {
    if (!text.trim()) return;
    const lower = text.toLowerCase();
    const match = guardianResponses.find((r) => r.keywords.some((k) => lower.includes(k)));
    setMessages((m) => [...m, { role: 'user', text }, { role: 'assistant', text: match?.answer || defaultGuardianAnswer }]);
    setQuestion('');
  };
  return (
    <div>
      <PageHeader title="AI Security Guardian" subtitle="Predefined demo assistant — no external AI service" />
      <div className="guardian-layout">
        <div className="demo-card chat-card">
          <div className="chat-messages">{messages.map((m, i) => <div key={i} className={`chat-message ${m.role}`}><div className="chat-avatar">{m.role === 'assistant' ? <Bot size={17} /> : 'Y'}</div><p>{m.text}</p></div>)}</div>
          <div className="chat-input"><input value={question} onChange={(e) => setQuestion(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ask()} placeholder="Ask a security question..." /><button onClick={() => ask()}><ArrowRight size={17} /></button></div>
        </div>
        <div className="demo-card suggestion-card"><h3>Suggested questions</h3>{['How do I protect exposed API keys?', 'How should passwords be protected?', 'How can I prevent vulnerabilities?', 'What are secure coding practices?'].map((q) => <button key={q} onClick={() => ask(q)}>{q}<ArrowRight size={14} /></button>)}</div>
      </div>
    </div>
  );
}

export function HeatmapPage() {
  const heat = [
    ['Authentication', 3, 2, 1, 0], ['Secrets', 4, 3, 2, 1], ['Data Storage', 2, 4, 3, 1],
    ['Authorization', 1, 3, 4, 2], ['Dependencies', 0, 2, 3, 3], ['Configuration', 1, 2, 2, 4],
  ];
  return (
    <div>
      <PageHeader title="Risk Heatmap" subtitle="Visual risk concentration across security domains" />
      <div className="demo-card heatmap-card">
        <div className="heatmap-labels"><span />{['Critical', 'High', 'Medium', 'Low'].map((x) => <strong key={x}>{x}</strong>)}</div>
        {heat.map((row) => <div className="heatmap-row" key={row[0]}><strong>{row[0]}</strong>{row.slice(1).map((n, i) => <div key={i} className={`heat-cell h${n}`}><span>{n}</span></div>)}</div>)}
        <div className="heat-legend"><span>Low exposure</span><i /><i /><i /><i /><i /><span>High exposure</span></div>
      </div>
    </div>
  );
}

export function AttackPathPage() {
  const nodes = [
    { icon: KeyRound, title: 'Exposed credential', text: 'A fake API key is accidentally committed.' },
    { icon: Search, title: 'Credential discovery', text: 'A repository reader notices the secret.' },
    { icon: ShieldAlert, title: 'Unauthorized access', text: 'The credential is used against a demo service.' },
    { icon: AlertTriangle, title: 'Potential impact', text: 'Data access or account abuse becomes possible.' },
  ];
  return (
    <div>
      <PageHeader title="Attack Path Visualization" subtitle="Safe educational flow — no real attack is performed" />
      <div className="demo-banner"><ShieldCheck size={16} /> This visualization uses fictional credentials and simulated outcomes only.</div>
      <div className="attack-flow">{nodes.map((n, i) => { const Icon = n.icon; return <React.Fragment key={n.title}><div className="attack-node"><div className={`attack-icon a${i}`}><Icon size={22} /></div><h3>{n.title}</h3><p>{n.text}</p></div>{i < nodes.length - 1 && <ArrowRight className="flow-arrow" size={24} />}</React.Fragment>; })}</div>
      <div className="demo-card prevention-card"><h3><ShieldCheck size={18} /> Where to break the path</h3><div><span>1. Secret scanning</span><span>2. Immediate revocation</span><span>3. Least-privilege access</span><span>4. Runtime monitoring</span></div></div>
    </div>
  );
}

export function FixesPage() {
  const [code, setCode] = useState(sampleCode);
  const [fixed, setFixed] = useState(false);
  const [message, setMessage] = useState('');
  const applyFix = () => {
    if (!window.confirm('Apply the simulated secure fix? This changes demo code only.')) return;
    setCode((c) => c.replace(/const stripeKey = ".*?";/, 'const stripeKey = process.env.STRIPE_SECRET_KEY;').replace(/const adminPassword = ".*?";/, 'const adminPassword = process.env.ADMIN_PASSWORD;').replace(/const githubToken = ".*?";/, 'const githubToken = process.env.GITHUB_TOKEN;').replace(/password: ".*?"/, 'password: process.env.DB_PASSWORD'));
    setFixed(true);
    setMessage('Simulated fix applied. Fake credentials were replaced with environment variable references.');
  };
  const reset = () => { setCode(sampleCode); setFixed(false); setMessage('Demo code restored.'); };
  return (
    <div>
      <PageHeader title="Secure Fix" subtitle="Review detected issues and apply a clearly simulated fix" />
      {message && <div className="demo-banner"><CheckCircle2 size={16} /> {message}</div>}
      <div className="fix-layout">
        <div className="demo-card issue-list"><h3>Detected issues</h3>{vulnerabilities.slice(0, 5).map((v) => <div className="issue-item" key={v.id}><span className={severityClass(v.severity)}>{v.severity}</span><h4>{v.title}</h4><p>{v.explanation}</p><div className="fix-suggestion"><Wrench size={14} /><span>{v.fix}</span></div></div>)}</div>
        <div className="demo-card code-fix"><div className="editor-top"><span>demo-config.js</span><span>{fixed ? 'Secure demo version' : 'Unsafe demo version'}</span></div><textarea value={code} readOnly /><div className="fix-actions"><button className="demo-btn secondary" onClick={reset}><RotateCcw size={15} /> Reset demo</button><button className="demo-btn primary" onClick={applyFix} disabled={fixed}><Wrench size={15} /> {fixed ? 'Fix Applied' : 'Apply Simulated Fix'}</button></div></div>
      </div>
    </div>
  );
}

export function ReportsPage() {
  const [selected, setSelected] = useState(projects[0].id);
  const project = projects.find((p) => p.id === selected);
  const download = () => {
    const report = `CYBER SENTINELS - DEMO SECURITY REPORT\n\nProject: ${project.name}\nDeveloper: ${project.developer}\nScan date: ${project.scanDate}\nSecurity score: ${project.securityScore}/100\nRisk level: ${project.riskStatus}\n\nRecommended improvements:\n- Revoke and rotate exposed credentials\n- Move secrets to environment variables or a secret manager\n- Enforce least privilege and secure authorization\n- Add automated secret and dependency scans to CI/CD\n\nThis is simulated demo data.`;
    const url = URL.createObjectURL(new Blob([report], { type: 'text/plain' }));
    const link = document.createElement('a');
    link.href = url; link.download = `${project.name.replaceAll(' ', '-')}-demo-report.txt`; link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div>
      <PageHeader title="Security Reports" subtitle="Generate and download realistic mock reports" />
      <div className="demo-card report-card">
        <div className="report-controls"><label>Project<select value={selected} onChange={(e) => setSelected(e.target.value)}>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><button className="demo-btn primary" onClick={download}><Download size={15} /> Download Demo Report</button></div>
        <div className="report-preview"><div className="report-brand"><ShieldCheck size={28} /><div><strong>Cyber Sentinels</strong><span>SecureCode AI · Demo report</span></div></div><h2>{project.name}</h2><div className="report-grid"><span>Developer<strong>{project.developer}</strong></span><span>Scan date<strong>{project.scanDate}</strong></span><span>Risk level<strong>{project.riskStatus}</strong></span><span>Security score<strong>{project.securityScore}/100</strong></span></div><h3>Recommended improvements</h3><ul><li>Rotate exposed credentials and remove them from Git history.</li><li>Use environment variables or a managed secret store.</li><li>Enforce least privilege and secure authorization checks.</li><li>Automate secret, dependency, and SAST scans in CI/CD.</li></ul></div>
      </div>
    </div>
  );
}

export function HistoryPage() {
  const [filter, setFilter] = useState('');
  const rows = scanHistory.filter((s) => s.project.toLowerCase().includes(filter.toLowerCase()));
  return (
    <div>
      <PageHeader title="Scan History" subtitle="Previous mock scans with status and results" />
      <div className="demo-toolbar"><div className="search-box"><Search size={16} /><input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter project name..." /></div></div>
      <div className="demo-card"><div className="demo-table-wrap"><table className="demo-table"><thead><tr><th>Project</th><th>Scan date</th><th>Status</th><th>Results</th><th>Security score</th></tr></thead><tbody>{rows.map((r) => <tr key={r.id}><td>{r.project}</td><td>{r.date}</td><td><span className="status-pill"><CheckCircle2 size={12} /> {r.status}</span></td><td>{r.result}</td><td className="score">{r.score}</td></tr>)}</tbody></table></div></div>
    </div>
  );
}

export function SettingsPage() {
  const [demoMode, setDemoMode] = useState(true);
  const [alerts, setAlerts] = useState(true);
  return (
    <div><PageHeader title="Settings" subtitle="Demo preferences and platform controls" /><div className="demo-card settings-card"><div><strong>Demo mode</strong><p>Keep all features local and backend-free.</p></div><button className={`toggle ${demoMode ? 'on' : ''}`} onClick={() => setDemoMode(!demoMode)}><span /></button><div><strong>Security alerts</strong><p>Show simulated alert notifications.</p></div><button className={`toggle ${alerts ? 'on' : ''}`} onClick={() => setAlerts(!alerts)}><span /></button></div></div>
  );
}
