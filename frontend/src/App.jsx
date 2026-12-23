import React, { useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import Sidebar from './components/Sidebar';
import AgentActivityPage from './pages/AgentActivityPage';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import FixesPage from './pages/FixesPage';
import ReportsPage from './pages/ReportsPage';
import RiskAnalysisPage from './pages/RiskAnalysisPage';
import ScannerPage from './pages/ScannerPage';
import SettingsPage from './pages/SettingsPage';
import UploadPage from './pages/UploadPage';
import VerificationPage from './pages/VerificationPage';
import {
  AttackPathPage,
  GuardianPage,
  HeatmapPage,
  HistoryPage,
  MockProjectsPage,
} from './pages/MockFeaturePages';
import { api } from './services/api';

export default function App() {
  const [auth, setAuth] = useState(() => {
    const saved = localStorage.getItem('scai_auth') || sessionStorage.getItem('scai_auth');
    return saved ? JSON.parse(saved) : null;
  });
  const [activePage, setActivePage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [projects, setProjects] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [theme, setTheme] = useState('dark-cyber');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const refreshProjects = async () => {
    try {
      const res = await api.listProjects();
      const list = res.projects || [];
      setProjects(list);
      if (list.length > 0) {
        setActiveProject((prev) => list.find((p) => p.id === prev?.id) || list[0]);
      } else {
        setActiveProject(null);
      }
    } catch {
      // backend might be starting
    }
  };

  useEffect(() => {
    if (auth) {
      refreshProjects();
    }
  }, [auth]);

  const handleAuthSuccess = (res, rememberMe) => {
    const payload = { token: res.token, user: res.user };
    setAuth(payload);
    if (rememberMe) {
      localStorage.setItem('scai_auth', JSON.stringify(payload));
    } else {
      sessionStorage.setItem('scai_auth', JSON.stringify(payload));
    }
    setActivePage('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('scai_auth');
    sessionStorage.removeItem('scai_auth');
    setAuth(null);
    setActivePage('dashboard');
  };

  if (!auth) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="cyber-bg">
      <div className="app-shell">
        <Sidebar
          activePage={activePage}
          onNavigate={setActivePage}
          onLogout={handleLogout}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          activeProject={activeProject}
        />

        <main className="main-content">
          <div style={{ marginBottom: 14 }}>
            <button
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Toggle navigation"
            >
              <Menu size={20} />
            </button>
          </div>

          {activePage === 'dashboard' && (
            <DashboardPage
              onNavigate={setActivePage}
              activeProject={activeProject}
              onSelectProject={setActiveProject}
            />
          )}

          {activePage === 'projects' && <MockProjectsPage onNavigate={setActivePage} />}

          {activePage === 'upload' && (
            <UploadPage
              onProjectUploaded={(proj) => {
                setActiveProject(proj);
                refreshProjects();
              }}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'scanner' && (
            <ScannerPage
              projects={projects}
              activeProject={activeProject}
              onSelectProject={setActiveProject}
              onRefreshProjects={refreshProjects}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'risk' && (
            <RiskAnalysisPage
              projects={projects}
              activeProject={activeProject}
              onSelectProject={setActiveProject}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'heatmap' && <HeatmapPage />}

          {activePage === 'attack' && <AttackPathPage />}

          {activePage === 'guardian' && <GuardianPage />}

          {activePage === 'fixes' && (
            <FixesPage
              projects={projects}
              activeProject={activeProject}
              onSelectProject={setActiveProject}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'agents' && <AgentActivityPage />}

          {activePage === 'verification' && (
            <VerificationPage
              projects={projects}
              activeProject={activeProject}
              onSelectProject={setActiveProject}
              onRefreshProjects={refreshProjects}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'reports' && (
            <ReportsPage
              projects={projects}
              activeProject={activeProject}
              onSelectProject={setActiveProject}
              onNavigate={setActivePage}
            />
          )}

          {activePage === 'history' && <HistoryPage />}

          {activePage === 'settings' && (
            <SettingsPage
              user={auth.user}
              theme={theme}
              onThemeChange={setTheme}
              onLogout={handleLogout}
            />
          )}
        </main>
      </div>
    </div>
  );
}
