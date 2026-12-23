import re
import shutil
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Tuple
from ..config import BACKUPS_DIR, EXTRACTED_DIR


def _infer_env_var_name(finding: Dict[str, Any]) -> str:
    rule_map = {
        "aws-access-key": "AWS_ACCESS_KEY_ID",
        "google-api-key": "GEMINI_API_KEY",
        "stripe-secret-key": "STRIPE_SECRET_KEY",
        "github-token": "GITHUB_TOKEN",
        "openai-api-key": "OPENAI_API_KEY",
        "private-key-block": "PRIVATE_SIGNING_KEY",
        "database-uri-credentials": "DATABASE_URL",
        "jwt-bearer-token": "JWT_AUTH_TOKEN",
        "webhook-or-slack-token": "SLACK_BOT_TOKEN",
    }
    rid = finding.get("rule_id", "")
    if rid in rule_map:
        return rule_map[rid]

    snippet = finding.get("code_snippet_redacted", "")
    m = re.search(r"\b([A-Za-z_][A-Za-z0-9_]*)\s*[:=]", snippet)
    if m:
        candidate = re.sub(r"[^A-Za-z0-9_]", "_", m.group(1)).upper()
        if len(candidate) >= 3:
            return candidate
    return "APP_SECRET_KEY"


def _language_style(file_path: str) -> str:
    ext = Path(file_path).suffix.lower()
    if ext in {".py"}:
        return "python"
    if ext in {".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs"}:
        return "javascript"
    if ext in {".env"} or Path(file_path).name.startswith(".env"):
        return "env"
    return "generic"


def build_fix_example(finding: Dict[str, Any]) -> Dict[str, str]:
    env_var = _infer_env_var_name(finding)
    style = _language_style(finding["file_path"])

    if style == "python":
        before = f'{env_var.lower()} = "REDACTED_SECRET_VALUE"'
        after = f'import os\n{env_var.lower()} = os.environ.get("{env_var}", "")'
    elif style == "javascript":
        before = f'const {env_var.lower()} = "REDACTED_SECRET_VALUE";'
        after = f'const {env_var.lower()} = process.env.{env_var} || "";'
    elif style == "env":
        before = f'{env_var}=REDACTED_SECRET_VALUE'
        after = f'# Moved to secure secret manager / local untracked .env\n{env_var}=your_{env_var.lower()}_here'
    else:
        before = f'{env_var} = "REDACTED_SECRET_VALUE"'
        after = f'{env_var} = "${{{env_var}}}"'

    why_map = {
        "Critical": (
            f"Exposed {finding['category']} credentials allow immediate unauthorized access, "
            "data exfiltration, or cloud/billing abuse if leaked in source control or build artifacts."
        ),
        "High": (
            f"Hardcoded {finding['category']} values can be extracted by anyone with repository or bundle access, "
            "compromising downstream services and user data."
        ),
        "Medium": (
            f"Embedded {finding['category']} weakens defense-in-depth and prevents safe key rotation across environments."
        ),
        "Low": (
            "Sensitive configuration committed to project files risks accidental exposure in future commits."
        ),
    }

    return {
        "env_var_name": env_var,
        "why_it_matters": why_map.get(finding["severity"], why_map["Medium"]),
        "recommended_solution": (
            f"Externalize the credential into the `{env_var}` environment variable, add `.env` to `.gitignore`, "
            "and provide a non-sensitive placeholder in `.env.example`."
        ),
        "before_code": before,
        "after_code": after,
        "env_example_addition": f"{env_var}=your_{env_var.lower()}_here",
        "gitignore_addition": ".env\n.env.local\n*.pem\n*.key",
    }


def apply_approved_fix(project_id: str, fix: Dict[str, Any]) -> Tuple[bool, str, str]:
    """
    Creates a backup of the target file before modifying it, then safely replaces
    the hardcoded secret on the target line with an environment variable reference.
    Also updates .env.example and .gitignore in the extracted project folder.
    Returns (success, backup_path_str, message).
    """
    project_root = (EXTRACTED_DIR / project_id).resolve()
    target_file = (project_root / fix["file_path"]).resolve()

    if not str(target_file).startswith(str(project_root)) or not target_file.exists():
        return False, "", "Target file not found in extracted project workspace."

    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d%H%M%S")
    backup_root = BACKUPS_DIR / project_id / timestamp
    backup_file = backup_root / fix["file_path"]
    backup_file.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(target_file, backup_file)

    text = target_file.read_text(encoding="utf-8", errors="ignore")
    lines = text.splitlines()
    line_idx = max(0, int(fix["line_number"]) - 1)
    env_var = fix["env_var_name"]
    style = _language_style(fix["file_path"])

    if line_idx < len(lines):
        orig_line = lines[line_idx]
        indent = re.match(r"^(\s*)", orig_line).group(1)

        if style == "python":
            m = re.match(r"^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*.+$", orig_line)
            var_name = m.group(1) if m else env_var.lower()
            lines[line_idx] = f'{indent}{var_name} = os.environ.get("{env_var}", "")'
            if not any("import os" in l for l in lines[:15]):
                lines.insert(0, "import os")
        elif style == "javascript":
            m = re.match(r"^\s*(?:(const|let|var)\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*.+$", orig_line)
            decl = f"{m.group(1)} " if (m and m.group(1)) else "const "
            var_name = m.group(2) if m else env_var.lower()
            lines[line_idx] = f'{indent}{decl}{var_name} = process.env.{env_var} || "";'
        elif style == "env":
            lines[line_idx] = f"{env_var}=your_{env_var.lower()}_here"
        else:
            # Generic quoted literal replacement
            replaced = re.sub(r"([\"'])[^\"']{5,}\1", f'"${{{env_var}}}"', orig_line, count=1)
            if replaced == orig_line:
                lines[line_idx] = f"{indent}# Removed hardcoded secret; set {env_var} in environment"
            else:
                lines[line_idx] = replaced

        target_file.write_text("\n".join(lines) + "\n", encoding="utf-8")

    # Safely update .env.example
    env_example = project_root / ".env.example"
    existing_example = env_example.read_text(encoding="utf-8", errors="ignore") if env_example.exists() else ""
    if env_var not in existing_example:
        addition = f"{env_var}=your_{env_var.lower()}_here\n"
        env_example.write_text(existing_example + ("\n" if existing_example and not existing_example.endswith("\n") else "") + addition, encoding="utf-8")

    # Safely update .gitignore
    gitignore = project_root / ".gitignore"
    existing_gi = gitignore.read_text(encoding="utf-8", errors="ignore") if gitignore.exists() else ""
    gi_lines = {l.strip() for l in existing_gi.splitlines() if l.strip()}
    to_add = [entry for entry in [".env", ".env.local", "*.pem", "*.key"] if entry not in gi_lines]
    if to_add:
        new_gi = existing_gi + ("\n" if existing_gi and not existing_gi.endswith("\n") else "") + "\n".join(to_add) + "\n"
        gitignore.write_text(new_gi, encoding="utf-8")

    return True, str(backup_file), f"Applied fix using {env_var} with backup created."
