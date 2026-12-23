# SECURECODE AI

**Autonomous Software Security & Data Leak Prevention System**

> *Secure Your Code. Protect Your Future.*

SecureCode AI is an Agentic AI cybersecurity web application designed to detect exposed API keys, passwords, tokens, and database credentials in source code archives, assess risk severity, propose safe environment-variable remediations with human-in-the-loop approval, verify fixes via re-scanning, and export audit-ready PDF & CSV reports.

---

## Architecture & Four Cooperating Agents

```
Project Upload (.zip)
   └──► 1. Scanner Agent          (Gitleaks when installed + Safe Python Rule Engine)
           └──► 2. Risk Analysis Agent  (Google Gemini API on redacted data or Rule-Based Fallback)
                   └──► 3. Fix Suggestion Agent (Env var refactors, .env.example & .gitignore)
                           └──► User Approval (Backup created before applying; Reject leaves untouched)
                                   └──► 4. Verification Agent (Re-scans & computes Final Security Score)
                                           └──► PDF / CSV Compliance Reports
```

---

## Tech Stack

- **Frontend:** React 18, Vite, CSS (Glassmorphism Cyber UI), Lucide React, Recharts
- **Backend:** Python, FastAPI, Uvicorn, Pydantic, ReportLab, HTTPX
- **Security:** Gitleaks (auto-detected if on PATH) + Safe Python Rule-Based Secret Engine
- **AI:** Google Gemini API (`GEMINI_API_KEY`, optional — rule-based fallback included)
- **Database:** MongoDB (`MONGODB_URI`, optional — local JSON fallback in `backend/data/store.json`)

---

## Windows PowerShell Demo Setup & Run

The upgraded frontend runs completely in the browser. It does not require the Python backend, database, GitHub API, or paid AI API.

Open PowerShell:

```powershell
cd "c:\Users\sathvikabandi\OneDrive\Attachments\Documents\cyber sentinals\securecode-ai\frontend"
npm install
npm run dev
```

Frontend URL: `http://127.0.0.1:5173`

To create a production build:

```powershell
npm run build
npm run preview
```

---

## Demo Authentication

- **Email:** `demo@cybersentinels.ai`
- **Password:** `demo1234`

The login fields are prefilled. Click **Enter Demo Platform** to open the full demo.

---

## Optional Configuration (`.env`)

Copy `.env.example` to `.env` in `securecode-ai/` to enable optional integrations:

- `GEMINI_API_KEY` — Enables Google Gemini AI-enhanced risk analysis (only redacted secret previews are ever sent).
- `MONGODB_URI` — Connects to MongoDB instead of the local JSON store.

---

## Security Guarantees

- Uploaded ZIP archives are validated for `.zip` extension, size limits (25 MB), file count limits (1,500), and zip-slip path traversal protection.
- Uploaded project code is **never executed**.
- Complete secret values are **never** displayed in the UI, stored in reports, or sent to Gemini.
- Approved fixes always create a timestamped backup in `backend/data/backups/` before modifying any file.
- Code is never automatically pushed to GitHub.
