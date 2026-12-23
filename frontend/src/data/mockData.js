export const dashboardMetrics = {
  totalProjects: 24,
  projectsScanned: 18,
  critical: 5,
  high: 12,
  medium: 21,
  securityScore: 87,
};

export const projects = [
  { id: 'ecommerce', name: 'E-Commerce Website', developer: 'Aarav Mehta', scanDate: '2026-12-22', securityScore: 72, riskStatus: 'High', files: 143 },
  { id: 'student', name: 'Student Management System', developer: 'Ishita Rao', scanDate: '2026-12-21', securityScore: 84, riskStatus: 'Medium', files: 98 },
  { id: 'hospital', name: 'Hospital Management Portal', developer: 'Rohan Kapoor', scanDate: '2026-12-20', securityScore: 63, riskStatus: 'Critical', files: 212 },
  { id: 'resume', name: 'AI Resume Matcher', developer: 'Meera Nair', scanDate: '2026-12-19', securityScore: 91, riskStatus: 'Low', files: 76 },
  { id: 'college', name: 'College Connect', developer: 'Vihaan Shah', scanDate: '2026-12-18', securityScore: 79, riskStatus: 'Medium', files: 126 },
  { id: 'banking', name: 'Banking Application', developer: 'Nitya Singh', scanDate: '2026-12-17', securityScore: 58, riskStatus: 'Critical', files: 287 },
];

export const vulnerabilities = [
  { id: 'v1', projectId: 'ecommerce', title: 'Stripe secret key exposed', category: 'API Key', severity: 'Critical', file: 'config/payment.js', line: 14, explanation: 'A live-format Stripe secret key is committed in source code and can be copied by anyone with repository access.', fix: 'Load STRIPE_SECRET_KEY from environment variables and rotate the exposed key.' },
  { id: 'v2', projectId: 'ecommerce', title: 'Weak JWT signing secret', category: 'Token', severity: 'High', file: 'auth/jwt.js', line: 8, explanation: 'A short static JWT secret makes forged authentication tokens feasible.', fix: 'Use a long random secret from a managed secret store.' },
  { id: 'v3', projectId: 'student', title: 'Database password in source', category: 'Database Credential', severity: 'Critical', file: 'config/database.py', line: 18, explanation: 'A database password is hard-coded, exposing the database to repository readers.', fix: 'Read DB_PASSWORD from environment variables and rotate the password.' },
  { id: 'v4', projectId: 'student', title: 'Debug mode enabled', category: 'Configuration', severity: 'Medium', file: 'settings.py', line: 42, explanation: 'Debug mode can disclose stack traces and internal application details.', fix: 'Set DEBUG=false in production and use centralized error logging.' },
  { id: 'v5', projectId: 'hospital', title: 'Patient API key exposed', category: 'API Key', severity: 'Critical', file: 'services/patient-api.js', line: 11, explanation: 'A healthcare API key is visible in client-side code.', fix: 'Move API calls to a server-side service and revoke the key.' },
  { id: 'v6', projectId: 'hospital', title: 'Plain-text admin password', category: 'Password', severity: 'Critical', file: 'seed/admin.sql', line: 7, explanation: 'A default administrator password is stored in a readable seed file.', fix: 'Remove the seed password and force a secure first-login reset.' },
  { id: 'v7', projectId: 'hospital', title: 'Missing access control', category: 'Authorization', severity: 'High', file: 'routes/records.js', line: 31, explanation: 'Patient record routes do not verify ownership or role permissions.', fix: 'Enforce server-side role and ownership checks for every record request.' },
  { id: 'v8', projectId: 'resume', title: 'OpenAI key in frontend bundle', category: 'API Key', severity: 'High', file: 'src/api/client.js', line: 9, explanation: 'An AI provider key can be extracted from a browser bundle.', fix: 'Proxy AI requests through a server and keep provider keys server-only.' },
  { id: 'v9', projectId: 'resume', title: 'Overly permissive CORS', category: 'Configuration', severity: 'Medium', file: 'server/cors.js', line: 5, explanation: 'The API accepts cross-origin requests from arbitrary websites.', fix: 'Allow only approved frontend origins.' },
  { id: 'v10', projectId: 'college', title: 'GitHub token committed', category: 'Token', severity: 'High', file: '.env.example', line: 3, explanation: 'A GitHub personal access token pattern is present in a tracked file.', fix: 'Revoke the token and replace it with a secret-manager reference.' },
  { id: 'v11', projectId: 'college', title: 'Unsafe file upload', category: 'Input Validation', severity: 'High', file: 'upload/file-handler.js', line: 27, explanation: 'Uploaded files are accepted without strict type and size validation.', fix: 'Validate MIME type, extension, size, and store uploads outside the web root.' },
  { id: 'v12', projectId: 'banking', title: 'Production database URI exposed', category: 'Database Credential', severity: 'Critical', file: 'config/db.config.js', line: 12, explanation: 'A production database URI contains credentials and host details.', fix: 'Remove the URI, rotate credentials, and inject it at runtime.' },
  { id: 'v13', projectId: 'banking', title: 'Hard-coded encryption key', category: 'Cryptography', severity: 'Critical', file: 'security/crypto.js', line: 16, explanation: 'A fixed encryption key would allow decryption if source is obtained.', fix: 'Use a KMS-managed key and a unique random IV per encryption.' },
  { id: 'v14', projectId: 'banking', title: 'Missing rate limiting', category: 'Security Control', severity: 'Medium', file: 'routes/login.js', line: 22, explanation: 'Login attempts have no throttling, enabling credential guessing.', fix: 'Add progressive throttling, lockout, and monitoring.' },
  { id: 'v15', projectId: 'banking', title: 'Sensitive logs', category: 'Information Exposure', severity: 'High', file: 'middleware/logger.js', line: 18, explanation: 'Authorization headers can be written to application logs.', fix: 'Redact secrets and sensitive headers before logging.' },
];

export const scanHistory = [
  { id: 's1', project: 'E-Commerce Website', date: '2026-12-22', status: 'Completed', result: '4 issues', score: 72 },
  { id: 's2', project: 'Student Management System', date: '2026-12-21', status: 'Completed', result: '3 issues', score: 84 },
  { id: 's3', project: 'Hospital Management Portal', date: '2026-12-20', status: 'Completed', result: '8 issues', score: 63 },
  { id: 's4', project: 'AI Resume Matcher', date: '2026-12-19', status: 'Completed', result: '2 issues', score: 91 },
  { id: 's5', project: 'College Connect', date: '2026-12-18', status: 'Completed', result: '5 issues', score: 79 },
  { id: 's6', project: 'Banking Application', date: '2026-12-17', status: 'Completed', result: '11 issues', score: 58 },
  { id: 's7', project: 'E-Commerce Website', date: '2026-12-14', status: 'Completed', result: '7 issues', score: 66 },
  { id: 's8', project: 'Hospital Management Portal', date: '2026-12-11', status: 'Completed', result: '10 issues', score: 59 },
  { id: 's9', project: 'Student Management System', date: '2026-12-08', status: 'Completed', result: '6 issues', score: 76 },
  { id: 's10', project: 'College Connect', date: '2026-12-04', status: 'Completed', result: '8 issues', score: 71 },
];

export const sampleCode = `// Demo payment configuration
const stripeKey = "sk_live_DEMO_ONLY_123456789";
const adminPassword = "DemoAdmin123!";
const githubToken = "ghp_DEMO_ONLY_123456789";

const dbConfig = {
  host: "demo-db.internal",
  username: "demo_user",
  password: "DemoDatabasePass!"
};

export function createPayment() {
  return fetch("/api/payments", {
    headers: { Authorization: "Bearer DEMO_TOKEN_ABC123" }
  });
}`;

export const guardianResponses = [
  { keywords: ['api', 'key', 'secret'], answer: 'Exposed API keys should be revoked immediately, removed from source, and replaced with a server-side environment variable or secret manager reference. Never commit a key again—even if it is rotated—because Git history may retain it.' },
  { keywords: ['password', 'protect'], answer: 'Use a password hashing algorithm such as Argon2id or bcrypt with a unique salt. Never store or compare raw passwords, and enforce MFA, rate limiting, and secure reset flows.' },
  { keywords: ['prevent', 'vulnerability'], answer: 'Prevent vulnerabilities with threat modeling, secure code review, dependency scanning, secret scanning, least privilege, input validation, and automated tests in CI/CD.' },
  { keywords: ['secure', 'coding', 'practice'], answer: 'Secure coding starts with input validation, output encoding, parameterized queries, least privilege, safe defaults, secure session handling, and explicit error handling without leaking internals.' },
  { keywords: ['code', 'security'], answer: 'A code security review should inspect authentication, authorization, secret handling, data validation, cryptography, dependencies, logging, and error behavior. Prioritize findings by exploitability and impact.' },
];

export const defaultGuardianAnswer = 'I can help with code security, exposed API keys, password protection, vulnerability prevention, and secure coding practices. Try asking about rotating an exposed key or protecting passwords.';

export const riskData = [
  { name: 'Critical', value: 5, color: '#FF4D6D' },
  { name: 'High', value: 12, color: '#FF9F1C' },
  { name: 'Medium', value: 21, color: '#386BFF' },
  { name: 'Low', value: 9, color: '#00E5FF' },
];

export const activityData = [
  { day: 'Mon', scans: 3, findings: 8 },
  { day: 'Tue', scans: 5, findings: 12 },
  { day: 'Wed', scans: 4, findings: 7 },
  { day: 'Thu', scans: 7, findings: 15 },
  { day: 'Fri', scans: 6, findings: 11 },
  { day: 'Sat', scans: 3, findings: 5 },
  { day: 'Sun', scans: 2, findings: 4 },
];
