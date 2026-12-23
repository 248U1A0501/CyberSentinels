import React from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  FolderKanban,
  FileBarChart2,
  FolderUp,
  LayoutDashboard,
  LogOut,
  ScanSearch,
  Settings,
  ShieldAlert,
  ShieldCheck,
  History,
  Zap,
  Wrench,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'projects', label: 'Mock Projects', icon: FolderKanban },
  { id: 'upload', label: 'Upload Project', icon: FolderUp },
  { id: 'scanner', label: 'Security Scanner', icon: ScanSearch },
  { id: 'guardian', label: 'AI Security Guardian', icon: Bot },
  { id: 'risk', label: 'Risk Analysis', icon: ShieldAlert },
  { id: 'heatmap', label: 'Risk Heatmap', icon: Activity },
  { id: 'attack', label: 'Attack Path', icon: Zap },
  { id: 'fixes', label: 'AI Fix Suggestions', icon: Wrench },
  { id: 'agents', label: 'Agent Activity', icon: Bot },
  { id: 'verification', label: 'Verification', icon: CheckCircle2 },
  { id: 'reports', label: 'Reports', icon: FileBarChart2 },
  { id: 'history', label: 'Scan History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ activePage, onNavigate, onLogout, open, onClose, activeProject }) {
  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <div className="brand-box">
        <div className="brand-icon">
          <ShieldCheck size={22} />
        </div>
        <div>
          <div className="brand-title">SECURECODE AI</div>
          <div className="brand-sub">Autonomous DLP System</div>
        </div>
      </div>

      {activeProject && (
        <div
          style={{
            padding: '10px 12px',
            borderRadius: 10,
            background: 'rgba(0, 229, 255, 0.07)',
            border: '1px solid rgba(0, 229, 255, 0.22)',
            marginBottom: 12,
          }}
        >
          <div style={{ fontSize: 11, color: '#94A3B8', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Activity size={12} color="#00E5FF" /> Active Project
          </div>
          <div
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: '#F8FAFC',
              marginTop: 2,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {activeProject.name}
          </div>
        </div>
      )}

      <nav className="nav-list">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={`nav-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => {
                onNavigate(item.id);
                onClose?.();
              }}
            >
              <Icon size={17} />
              <span>{item.label}</span>
            </button>
          );
        })}

        <button className="nav-item logout" onClick={onLogout}>
          <LogOut size={17} />
          <span>Logout</span>
        </button>
      </nav>
    </aside>
  );
}
