import json
from typing import Any, Dict, List, Optional
import httpx
from ..config import GEMINI_API_KEY, GEMINI_MODEL


def is_gemini_configured() -> bool:
    return bool(GEMINI_API_KEY)


async def analyze_with_gemini(
    project_name: str,
    findings: List[Dict[str, Any]],
    severity_counts: Dict[str, int],
    risk_score: int,
) -> Optional[Dict[str, Any]]:
    """
    Calls Google Gemini API using only REDACTED finding metadata.
    Never sends unredacted secret values.
    Returns None if Gemini is unconfigured or unavailable.
    """
    if not GEMINI_API_KEY:
        return None

    sanitized_findings = [
        {
            "id": f["id"],
            "file": f["file_path"],
            "line": f["line_number"],
            "category": f["category"],
            "severity": f["severity"],
            "redacted_preview": f["redacted_value"],
        }
        for f in findings[:25]
    ]

    prompt = (
        "You are a senior application security engineer. Analyze these REDACTED secret-scanning findings "
        f"for project '{project_name}'. Overall risk score: {risk_score}/100. "
        f"Severity counts: {json.dumps(severity_counts)}.\n"
        f"Findings: {json.dumps(sanitized_findings)}\n\n"
        "Respond ONLY in valid JSON with keys:\n"
        "- executive_summary (string, 2-3 concise sentences)\n"
        "- recommendations (array of 4-5 actionable strings)\n"
        "- finding_notes (object mapping finding id to a 1-2 sentence impact explanation)\n"
    )

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}"
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.2, "responseMimeType": "application/json"},
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code != 200:
                return None
            data = resp.json()
            text = (
                data.get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [{}])[0]
                .get("text", "")
            )
            if not text:
                return None
            parsed = json.loads(text)
            if isinstance(parsed, dict) and "executive_summary" in parsed:
                return parsed
    except Exception:
        return None

    return None
