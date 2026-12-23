import React from 'react';
import {
  Bot,
  FileBarChart2,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  ScanSearch,
  Settings,
  ShieldAlert,
  ShieldCheck,
  FolderKanban,
  Wrench,
  X,
  Zap,
} from 'lucide-react';

const items = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'projects', label: 'Mock Projects', icon: FolderKanban },
  { id: 'scanner', label: 'AI Code Scanner', icon: ScanSearch },
  { id: 'guardian', label: 'Security Guardian', icon: Bot },
  { id: 'heatmap', label: 'Risk Heatmap', icon: ShieldAlert },
  { id: 'attack', label: 'Attack Path', icon: Zap },
  { id: 'fixes', label: 'Secure Fix', icon: Wrench },
  { id: 'reports', label: 'Reports', icon: FileBarChart2 },
  { id: 'history', label: 'Scan History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function DemoSidebar({ active, onNavigate, onLogout, open, onClose, onOpen }) {
  return (
    <>
      <button className="demo-mobile-menu" onClick={onOpen} aria-label="Open navigation"><Menu size={20} /></button>
      <aside className={`demo-sidebar ${open ? 'open' : ''}`}>
        <div className="demo-brand"><div><ShieldCheck size={26} /></div><span><strong>Cyber Sentinels</strong><small>SecureCode AI</small></span><button onClick={onClose}><X size={18} /></button></div>
        <div className="demo-mode"><i /> DEMO MODE <span>Local only</span></div>
        <nav>{items.map((item) => { const Icon = item.icon; return <button key={item.id} className={active === item.id ? 'active' : ''} onClick={() => { onNavigate(item.id); onClose(); }}><Icon size={17} /><span>{item.label}</span></button>; })}</nav>
        <button className="logout" onClick={onLogout}><LogOut size={17} /> Logout</button>
      </aside>
    </>
  );
}
