import json
import os
import re
import shutil
import subprocess
import tempfile
import uuid
from pathlib import Path
from typing import Any, Dict, List, Tuple

IGNORED_DIRS = {
    ".git",
    "node_modules",
    "__pycache__",
    ".venv",
    "venv",
    "dist",
    "build",
    ".next",
    ".cache",
}

BINARY_EXTENSIONS = {
    ".png", ".jpg", ".jpeg", ".gif", ".ico", ".svg", ".webp",
    ".pdf", ".zip", ".tar", ".gz", ".exe", ".dll", ".so", ".dylib",
    ".woff", ".woff2", ".ttf", ".eot", ".mp3", ".mp4", ".pyc", ".lock",
}

SECRET_RULES: List[Dict[str, Any]] = [
    {
        "rule_id": "aws-access-key",
        "category": "AWS Access Key",
        "severity": "Critical",
        "pattern": re.compile(r"\b(AKIA[0-9A-Z]{16})\b"),
        "action": "Revoke the AWS IAM access key immediately and use IAM roles or AWS_ACCESS_KEY_ID environment variables.",
    },
    {
        "rule_id": "google-api-key",
        "category": "Google / Gemini API Key",
        "severity": "Critical",
        "pattern": re.compile(r"\b(AIza[0-9A-Za-z\-_]{35})\b"),
        "action": "Rotate the Google API key in Google Cloud Console and load it from GEMINI_API_KEY via environment variables.",
    },
    {
        "rule_id": "stripe-secret-key",
        "category": "Stripe Secret Key",
        "severity": "Critical",
        "pattern": re.compile(r"\b(sk_(?:live|test)_[0-9a-zA-Z]{16,})\b"),
        "action": "Roll the Stripe API key immediately and inject it at runtime via STRIPE_SECRET_KEY.",
    },
    {
        "rule_id": "github-token",
        "category": "GitHub Access Token",
        "severity": "Critical",
        "pattern": re.compile(r"\b(gh[pousr]_[A-Za-z0-9_]{20,})\b"),
        "action": "Revoke the GitHub personal access token and use GitHub Actions secrets or GITHUB_TOKEN.",
    },
    {
        "rule_id": "openai-api-key",
        "category": "OpenAI API Key",
        "severity": "Critical",
        "pattern": re.compile(r"\b(sk-[A-Za-z0-9\-_]{20,})\b"),
        "action": "Rotate the OpenAI key and reference OPENAI_API_KEY from a secure secret manager or .env file.",
    },
    {
        "rule_id": "private-key-block",
        "category": "Private Cryptographic Key",
        "severity": "Critical",
        "pattern": re.compile(r"(-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----)"),
        "action": "Remove private keys from source control immediately and mount them securely via secrets management.",
    },
    {
        "rule_id": "database-uri-credentials",
        "category": "Database Credentials in URI",
        "severity": "High",
        "pattern": re.compile(r"((?:mongodb(?:\+srv)?|postgres(?:ql)?|mysql|redis):\/\/[^:\s\"']+:[^@\s\"']+@[^\s\"']+)"),
        "action": "Move database connection strings with embedded passwords into DATABASE_URL / MONGODB_URI environment variables.",
    },
    {
        "rule_id": "jwt-bearer-token",
        "category": "Hardcoded JWT / Bearer Token",
        "severity": "High",
        "pattern": re.compile(r"\b(eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})\b"),
        "action": "Remove hardcoded JWT tokens from code and generate or fetch tokens dynamically.",
    },
    {
        "rule_id": "generic-api-key-assignment",
        "category": "Hardcoded API Key / Secret",
        "severity": "High",
        "pattern": re.compile(
            r"(?i)\b(?:api_key|apikey|api_secret|client_secret|auth_token|access_token|secret_key|jwt_secret)\b\s*[:=]\s*[\"']([A-Za-z0-9_\-\/+=.!@#$%^&*]{8,})[\"']"
        ),
        "action": "Replace hardcoded secret assignment with an environment variable lookup (os.environ.get / process.env).",
    },
    {
        "rule_id": "generic-password-assignment",
        "category": "Hardcoded Password",
        "severity": "Medium",
        "pattern": re.compile(
            r"(?i)\b(?:password|passwd|db_pass|admin_password|smtp_password)\b\s*[:=]\s*[\"']([^\"'\s]{5,})[\"']"
        ),
        "action": "Never hardcode passwords in source files; load credentials from environment variables or a vault.",
    },
    {
        "rule_id": "webhook-or-slack-token",
        "category": "Slack / Webhook Token",
        "severity": "Medium",
        "pattern": re.compile(r"\b(xox[baprs]-[0-9A-Za-z\-]{10,})\b"),
        "action": "Rotate the Slack token and store it in SLACK_BOT_TOKEN.",
    },
    {
        "rule_id": "dotenv-committed-secret",
        "category": "Committed .env Secret",
        "severity": "Low",
        "pattern": re.compile(r"(?i)^(?:[A-Z0-9_]*(?:KEY|SECRET|TOKEN|PASSWORD|PASS)[A-Z0-9_]*)\s*=\s*([^\s#\"']{6,}|[\"'][^\"']{6,}[\"'])\s*$"),
        "action": "Ensure .env files are listed in .gitignore and only commit .env.example with placeholder values.",
    },
]

PLACEHOLDER_HINTS = {
    "your_", "example", "placeholder", "changeme", "dummy", "test_only", "xxx", "****", "<your", "${", "os.environ", "process.env"
}


def redact_secret(value: str) -> str:
    """Redacts a secret value so full secrets are never exposed in UI, logs, AI prompts, or reports."""
    v = value.strip().strip("\"'")
    if len(v) <= 6:
        return "***REDACTED***"
    if len(v) <= 12:
        return f"{v[:2]}***{v[-2:]}"
    return f"{v[:4]}***{v[-4:]}"


def redact_line(line: str, secret_val: str) -> str:
    redacted = redact_secret(secret_val)
    return line.replace(secret_val, redacted).strip()[:180]


def is_placeholder(val: str) -> bool:
    low = val.lower().strip().strip("\"'")
    if len(low) < 5:
        return True
    if any(h in low for h in PLACEHOLDER_HINTS):
        return True
    if set(low) <= {"*", "x", "0", "."}:
        return True
    return False


def gitleaks_available() -> bool:
    return shutil.which("gitleaks") is not None


def _run_gitleaks(project_dir: Path, project_id: str) -> List[Dict[str, Any]]:
    findings: List[Dict[str, Any]] = []
    if not gitleaks_available():
        return findings

    with tempfile.NamedTemporaryFile(suffix=".json", delete=False) as tmp:
        report_path = Path(tmp.name)

    try:
        cmd = [
            "gitleaks",
            "detect",
            "--no-git",
            "--source",
            str(project_dir),
            "--report-format",
            "json",
            "--report-path",
            str(report_path),
            "--exit-code",
            "0",
        ]
        subprocess.run(cmd, capture_output=True, text=True, timeout=45, check=False)
        if report_path.exists() and report_path.stat().st_size > 0:
            raw = json.loads(report_path.read_text(encoding="utf-8", errors="ignore"))
            if isinstance(raw, list):
                for item in raw:
                    secret = str(item.get("Secret", "") or item.get("Match", ""))
                    if not secret or is_placeholder(secret):
                        continue
                    rel_file = str(item.get("File", "")).replace("\\", "/")
                    try:
                        rel_file = str(Path(rel_file).relative_to(project_dir)).replace("\\", "/")
                    except Exception:
                        pass
                    line_num = int(item.get("StartLine", 1) or 1)
                    rule_id = str(item.get("RuleID", "gitleaks-secret"))
                    findings.append({
                        "id": f"f-{uuid.uuid4().hex[:8]}",
                        "project_id": project_id,
                        "file_path": rel_file,
                        "line_number": line_num,
                        "category": item.get("Description", "Exposed Secret (Gitleaks)"),
                        "severity": "High",
                        "redacted_value": redact_secret(secret),
                        "rule_id": rule_id,
                        "recommended_action": "Remove hardcoded secret, rotate the credential, and load from environment variables.",
                        "code_snippet_redacted": redact_line(str(item.get("Match", secret)), secret),
                        "status": "open",
                        "detector": "gitleaks",
                    })
    except Exception:
        pass
    finally:
        if report_path.exists():
            report_path.unlink(missing_ok=True)

    return findings


def scan_project_directory(project_dir: Path, project_id: str) -> Tuple[List[Dict[str, Any]], str, int]:
    """
    Scans extracted project files using Gitleaks (if installed) and safe Python rule-based engine.
    Returns (findings, detector_used, files_scanned).
    """
    findings: List[Dict[str, Any]] = []
    seen_keys = set()
    files_scanned = 0

    gitleaks_used = False
    if gitleaks_available():
        gl_findings = _run_gitleaks(project_dir, project_id)
        if gl_findings:
            gitleaks_used = True
            for gf in gl_findings:
                key = (gf["file_path"], gf["line_number"], gf["redacted_value"])
                if key not in seen_keys:
                    seen_keys.add(key)
                    findings.append(gf)

    for root, dirs, files in os.walk(project_dir):
        dirs[:] = [d for d in dirs if d not in IGNORED_DIRS]
        for fname in files:
            fpath = Path(root) / fname
            if fpath.suffix.lower() in BINARY_EXTENSIONS:
                continue
            if fname.endswith(".example") or fname.endswith(".sample"):
                continue

            files_scanned += 1
            rel_path = str(fpath.relative_to(project_dir)).replace("\\", "/")

            try:
                text = fpath.read_text(encoding="utf-8", errors="ignore")
            except Exception:
                continue

            lines = text.splitlines()
            is_env_file = fname == ".env" or fname.startswith(".env.")

            for idx, line in enumerate(lines, start=1):
                stripped = line.strip()
                if not stripped or stripped.startswith("#") or stripped.startswith("//"):
                    continue

                for rule in SECRET_RULES:
                    if rule["rule_id"] == "dotenv-committed-secret" and not is_env_file:
                        continue
                    match = rule["pattern"].search(line)
                    if not match:
                        continue
                    secret_val = match.group(1) if match.groups() else match.group(0)
                    if is_placeholder(secret_val):
                        continue

                    redacted = redact_secret(secret_val)
                    dedup_key = (rel_path, idx, redacted)
                    if dedup_key in seen_keys:
                        continue
                    seen_keys.add(dedup_key)

                    findings.append({
                        "id": f"f-{uuid.uuid4().hex[:8]}",
                        "project_id": project_id,
                        "file_path": rel_path,
                        "line_number": idx,
                        "category": rule["category"],
                        "severity": rule["severity"],
                        "redacted_value": redacted,
                        "rule_id": rule["rule_id"],
                        "recommended_action": rule["action"],
                        "code_snippet_redacted": redact_line(line, secret_val),
                        "status": "open",
                        "detector": "rule-engine",
                    })
                    break

    detector_used = "gitleaks+rule-engine" if gitleaks_used else "rule-engine"
    return findings, detector_used, files_scanned
