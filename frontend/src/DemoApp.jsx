import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import DemoSidebar from './components/DemoSidebar';
import {
  AttackPathPage,
  DashboardPage,
  FixesPage,
  GuardianPage,
  HeatmapPage,
  HistoryPage,
  ProjectsPage,
  ReportsPage,
  ScannerPage,
  SettingsPage,
} from './pages/DemoPages';

function DemoLogin({ onLogin }) {
  const [email, setEmail] = useState('demo@cybersentinels.ai');
  const [password, setPassword] = useState('demo1234');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const submit = (e) => {
    e.preventDefault();
    if (!email.includes('@') || password.length < 4) {
      setError('Enter a valid demo email and at least 4 password characters.');
      return;
    }
    onLogin();
  };
  return (
    <div className="login-page">
      <div className="login-orb one" /><div className="login-orb two" />
      <div className="login-panel">
        <div className="login-brand"><div><ShieldCheck size={30} /></div><span><strong>CYBER SENTINELS</strong><small>SecureCode AI</small></span></div>
        <div className="login-heading"><span><Sparkles size={14} /> AI-POWERED SECURITY PLATFORM</span><h1>Secure your code.<br /><em>Protect your future.</em></h1><p>Explore a complete cybersecurity intelligence platform in a safe, local demo environment.</p></div>
        <div className="login-demo"><i /> DEMO MODE · NO BACKEND REQUIRED</div>
        <form onSubmit={submit}>
          {error && <div className="login-error">{error}</div>}
          <label>Email address<div className="login-input"><Mail size={16} /><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div></label>
          <label>Password<div className="login-input"><Lock size={16} /><input type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} /><button type="button" onClick={() => setShow(!show)}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
          <button className="login-submit" type="submit">Enter Demo Platform <ShieldCheck size={17} /></button>
        </form>
        <p className="login-foot">Demo credentials are prefilled. No real account or secret is used.</p>
      </div>
    </div>
  );
}

export default function DemoApp() {
  const [auth, setAuth] = useState(() => sessionStorage.getItem('cyber-sentinels-demo') === 'true');
  const [page, setPage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const login = () => { sessionStorage.setItem('cyber-sentinels-demo', 'true'); setAuth(true); };
  const logout = () => { sessionStorage.removeItem('cyber-sentinels-demo'); setAuth(false); setPage('dashboard'); };
  if (!auth) return <DemoLogin onLogin={login} />;
  const pages = {
    dashboard: <DashboardPage onNavigate={setPage} />,
    projects: <ProjectsPage onNavigate={setPage} />,
    scanner: <ScannerPage />,
    guardian: <GuardianPage />,
    heatmap: <HeatmapPage />,
    attack: <AttackPathPage />,
    fixes: <FixesPage />,
    reports: <ReportsPage />,
    history: <HistoryPage />,
    settings: <SettingsPage />,
  };
  return (
    <div className="demo-app">
      <DemoSidebar active={page} onNavigate={setPage} onLogout={logout} open={sidebarOpen} onClose={() => setSidebarOpen(false)} onOpen={() => setSidebarOpen(true)} />
      <main className="demo-main">
        <div className="demo-topline"><button onClick={() => setSidebarOpen(true)}>Menu</button><span><i /> SYSTEM STATUS: SECURE</span></div>
        {pages[page]}
      </main>
    </div>
  );
}
