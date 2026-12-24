import {
  activityData,
  dashboardMetrics,
  guardianResponses,
  projects,
  riskData,
  scanHistory,
  vulnerabilities,
} from '../data/mockData';

const wait = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms));
const BACKEND_URL = (
  import.meta.env.VITE_API_BASE_URL || 'https://securecode-ai-backend-yq4s.onrender.com'
).replace(/\/$/, '');

const backendRequest = async (path, options = {}) => {
  const response = await fetch(`${BACKEND_URL}${path}`, options);
  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message = typeof payload === 'object' ? payload.detail : payload;
    throw new Error(message || `Backend request failed (${response.status})`);
  }
  return payload;
};

const backendJson = (path, options = {}) => {
  const headers = options.body instanceof FormData
    ? options.headers
    : { 'Content-Type': 'application/json', ...options.headers };
  return backendRequest(path, { ...options, headers });
};

const projectRows = projects.map((project, index) => ({
  id: project.id,
  name: project.name,
  filename: `${project.id}-demo.zip`,
  developer: project.developer,
  scan_date: project.scanDate,
  status: 'completed',
  security_score: project.securityScore,
  findings_count: vulnerabilities.filter((v) => v.projectId === project.id).length,
  file_count: project.files,
  upload_date: project.scanDate,
  is_demo: true,
}));

const findingRows = vulnerabilities.map((v, index) => ({
  id: v.id,
  file_path: v.file,
  line_number: v.line,
  category: v.category,
  severity: v.severity,
  redacted_value: v.category === 'Password'
    ? 'DemoPass••••'
    : v.category === 'Database Credential'
    ? 'DB_PASS••••'
    : 'DEMO_SECRET••••',
  recommended_action: v.fix,
  title: v.title,
  explanation: v.explanation,
}));

const fixStatuses = {};

const getProject = (id) => projectRows.find((p) => p.id === id) || projectRows[0];
const getFindings = (id) => findingRows.filter((f) => vulnerabilities.find((v) => v.id === f.id)?.projectId === id);

const makeRiskAnalysis = (id) => {
  const findings = getFindings(id);
  const counts = { Critical: 0, High: 0, Medium: 0, Low: 0 };
  findings.forEach((f) => counts[f.severity]++);
  const project = getProject(id);
  return {
    overall_risk_score: 100 - project.security_score,
    security_score: project.security_score,
    severity_counts: counts,
    executive_summary: `${project.name} has ${findings.length} simulated security findings. Prioritize exposed credentials and authorization weaknesses before deployment.`,
    ai_provider: 'Local Demo Risk Engine',
    recommendations: [
      'Revoke and rotate exposed credentials immediately.',
      'Move secrets to environment variables or a managed secret store.',
      'Enforce least privilege and server-side authorization checks.',
      'Add secret scanning and dependency checks to CI/CD.',
    ],
    finding_explanations: findings.map((f) => ({
      finding_id: f.id,
      category: f.category,
      file_path: f.file_path,
      line_number: f.line_number,
      severity: f.severity,
      explanation: f.explanation,
    })),
  };
};

const makeFixes = (id) => getFindings(id).map((f, index) => ({
  id: `fix-${f.id}`,
  category: f.category,
  severity: f.severity,
  file_path: f.file_path,
  line_number: f.line_number,
  env_var_name: f.category === 'Database Credential' ? 'DB_PASSWORD' : f.category === 'Password' ? 'ADMIN_PASSWORD' : 'SECURE_API_KEY',
  why_it_matters: f.explanation,
  recommended_solution: f.recommended_action,
  before_code: `${f.category.toLowerCase()} = "DEMO_ONLY_FAKE_SECRET"`,
  after_code: `${f.category.toLowerCase()} = process.env.${f.category === 'Database Credential' ? 'DB_PASSWORD' : 'SECURE_API_KEY'}`,
  env_example_addition: `${f.category === 'Database Credential' ? 'DB_PASSWORD' : 'SECURE_API_KEY'}=replace_with_secret`,
  gitignore_addition: '.env\n.env.*\n!.env.example',
  status: fixStatuses[`fix-${f.id}`] || 'pending',
  applied_at: fixStatuses[`fix-${f.id}`] === 'approved' ? 'Demo simulated application' : null,
}));

const demoApi = {
  baseUrl: 'local-demo',

  login: async ({ email }) => {
    await wait();
    return { token: 'demo-local-token', user: { full_name: 'Cyber Sentinel Demo', email, organization: 'Cyber Sentinels Lab' } };
  },
  signup: async ({ full_name, email, organization }) => {
    await wait();
    return { token: 'demo-local-token', user: { full_name, email, organization: organization || 'Cyber Sentinels Lab' } };
  },
  forgotPassword: async (email) => {
    await wait();
    return { message: `A demo reset link was simulated for ${email}. No email was sent.` };
  },

  getHealth: async () => ({ status: 'ok', mode: 'local-demo' }),
  getDashboard: async () => {
    await wait();
    return {
      is_demo_data: true,
      stats: {
        total_projects: dashboardMetrics.totalProjects,
        secrets_detected: 38,
        critical_risks: dashboardMetrics.critical,
        resolved_issues: 14,
        security_score: dashboardMetrics.securityScore,
      },
      risk_distribution: riskData,
      scan_activity: activityData,
      recent_alerts: vulnerabilities.slice(0, 4).map((v) => ({
        id: v.id,
        title: v.title,
        severity: v.severity,
      })),
      recent_scans: projectRows.slice(0, 5),
    };
  },
  getAgentsActivity: async () => {
    await wait();
    return {
      agents: [
        { id: 'scanner-agent', name: 'Scanner Agent', role: 'Secret Detection', status: 'completed', progress: 100, task_description: 'Scans source patterns for fake credentials and sensitive configuration.', completed_tasks: ['Parsed source files', 'Redacted fake secrets', 'Generated findings'] },
        { id: 'risk-agent', name: 'Risk Agent', role: 'Severity & Impact', status: 'completed', progress: 100, task_description: 'Ranks findings by exploitability and security impact.', completed_tasks: ['Calculated severity', 'Built attack context', 'Generated recommendations'] },
        { id: 'fix-agent', name: 'Fix Agent', role: 'Remediation', status: 'awaiting_approval', progress: 82, task_description: 'Creates safe, simulated environment-variable remediation proposals.', completed_tasks: ['Prepared secure replacements', 'Created rollback preview'] },
        { id: 'verification-agent', name: 'Verification Agent', role: 'Post-Fix Validation', status: 'completed', progress: 100, task_description: 'Rechecks simulated fixes and calculates the final security score.', completed_tasks: ['Re-scanned demo code', 'Confirmed resolved findings'] },
      ],
      logs: [
        { agent_id: 'scanner-agent', message: 'Demo scan completed with redacted findings.', timestamp: new Date().toISOString() },
        { agent_id: 'risk-agent', message: 'Risk distribution and recommendations generated.', timestamp: new Date().toISOString() },
        { agent_id: 'fix-agent', message: 'Secure fix proposals await user confirmation.', timestamp: new Date().toISOString() },
      ],
    };
  },
  getSettings: async () => ({
    status: {
      backend: 'Local Demo',
      gemini: 'Mock AI Ready',
      scanner: 'Local Pattern Engine',
      database: 'In-memory Demo',
    },
    settings: { theme: 'dark-cyber', auto_analyze: true },
  }),
  updateSettings: async (payload) => {
    await wait();
    return payload;
  },

  listProjects: async () => {
    await wait();
    return { projects: projectRows };
  },
  uploadProject: async (file, authorized, onProgress) => {
    if (!authorized) throw new Error('Authorization confirmation is required.');
    for (const progress of [18, 52, 84, 100]) {
      onProgress?.(progress);
      await wait(140);
    }
    return {
      project: {
        id: 'uploaded-demo',
        name: file.name.replace(/\.zip$/i, ''),
        filename: file.name,
        status: 'completed',
        security_score: 82,
        findings_count: 3,
        file_count: 42,
        is_demo: true,
      },
    };
  },
  scanProject: async () => {
    await wait(900);
    return { message: 'Demo scan completed successfully.' };
  },
  deleteProject: async () => ({ message: 'Demo project removed from this session.' }),

  getFindings: async (id) => {
    await wait();
    return { findings: getFindings(id) };
  },
  getRiskAnalysis: async (id) => {
    await wait();
    return { analysis: makeRiskAnalysis(id) };
  },

  getFixes: async (id) => {
    await wait();
    return { fixes: makeFixes(id) };
  },
  approveFix: async (projectId, fixId) => {
    await wait();
    fixStatuses[fixId] = 'approved';
    return { message: 'Demo fix approved and simulated successfully.' };
  },
  rejectFix: async (projectId, fixId) => {
    await wait();
    fixStatuses[fixId] = 'rejected';
    return { message: 'Demo fix rejected. Source remains unchanged.' };
  },

  getVerification: async (id) => {
    await wait();
    const findings = getFindings(id);
    const approved = Object.values(fixStatuses).filter((s) => s === 'approved').length;
    const resolved = findings.slice(0, Math.min(approved, findings.length));
    return {
      previous_findings: findings,
      approved_fixes: makeFixes(id).filter((f) => f.status === 'approved'),
      verification: {
        status: approved ? 'verification_complete' : 'pending',
        verification_progress: approved ? 100 : 0,
        resolved_count: resolved.length,
        remaining_count: findings.length - resolved.length,
        final_security_score: Math.min(100, getProject(id).security_score + resolved.length * 4),
        resolved_findings: resolved,
        remaining_findings: findings.slice(resolved.length),
      },
    };
  },
  verifyProject: async () => {
    await wait(850);
    return { message: 'Demo verification completed.' };
  },

  downloadReport: async (projectId, format) => {
    await wait();
    const project = getProject(projectId);
    const content = `CYBER SENTINELS - SECURECODE AI DEMO REPORT\n\nProject: ${project.name}\nDeveloper: ${project.developer}\nScan date: ${project.scan_date}\nVulnerabilities: ${project.findings_count}\nRisk level: ${project.security_score < 70 ? 'Critical' : project.security_score < 85 ? 'Medium' : 'Low'}\nSecurity score: ${project.security_score}/100\n\nRecommended improvements:\n- Revoke and rotate exposed credentials.\n- Move secrets to environment variables or a managed secret store.\n- Enforce least privilege and secure authorization.\n- Add automated secret and dependency scans to CI/CD.\n\nThis report contains simulated demo data only.`;
    const blob = new Blob([content], { type: format === 'csv' ? 'text/csv' : 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `securecode-report-${projectId}.${format}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};

const backendApi = {
  baseUrl: BACKEND_URL,

  login: ({ email, password, remember_me }) =>
    backendJson('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, remember_me }),
    }),
  signup: (payload) =>
    backendJson('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  forgotPassword: (email) =>
    backendJson('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  getHealth: () => backendJson('/api/health'),
  getDashboard: () => backendJson('/api/dashboard'),
  getAgentsActivity: () => backendJson('/api/agents/activity'),
  getSettings: () => backendJson('/api/settings'),
  updateSettings: (payload) =>
    backendJson('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  listProjects: () => backendJson('/api/projects'),
  uploadProject: async (file, authorized, onProgress) => {
    const form = new FormData();
    form.append('file', file);
    form.append('authorized', String(authorized));
    onProgress?.(15);
    const response = await backendJson('/api/projects/upload', {
      method: 'POST',
      body: form,
    });
    onProgress?.(100);
    return response;
  },
  scanProject: (projectId) =>
    backendJson(`/api/projects/${projectId}/scan`, { method: 'POST' }),
  deleteProject: (projectId) =>
    backendJson(`/api/projects/${projectId}`, { method: 'DELETE' }),

  getFindings: (projectId) =>
    backendJson(`/api/projects/${projectId}/findings`),
  getRiskAnalysis: (projectId, refresh = false) =>
    backendJson(`/api/projects/${projectId}/risk-analysis${refresh ? '?refresh=true' : ''}`),
  getFixes: (projectId) =>
    backendJson(`/api/projects/${projectId}/fixes`),
  approveFix: (projectId, fixId) =>
    backendJson(`/api/projects/${projectId}/fixes/${fixId}/approve`, { method: 'POST' }),
  rejectFix: (projectId, fixId) =>
    backendJson(`/api/projects/${projectId}/fixes/${fixId}/reject`, { method: 'POST' }),

  getVerification: (projectId) =>
    backendJson(`/api/projects/${projectId}/verification`),
  verifyProject: (projectId) =>
    backendJson(`/api/projects/${projectId}/verify`, { method: 'POST' }),

  downloadReport: async (projectId, format) => {
    const response = await fetch(
      `${BACKEND_URL}/api/projects/${projectId}/report/${format}`
    );
    if (!response.ok) {
      throw new Error(`Report download failed (${response.status})`);
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `securecode-report-${projectId}.${format}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};

export const api = backendApi;

export const mockGuardianAnswer = (question) => {
  const lower = question.toLowerCase();
  const match = guardianResponses.find((response) =>
    response.keywords.some((keyword) => lower.includes(keyword))
  );
  return match?.answer || 'I can help with code security, exposed API keys, password protection, vulnerability prevention, and secure coding practices.';
};

export const mockScanHistory = scanHistory;
