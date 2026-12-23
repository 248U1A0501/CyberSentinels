from typing import Any, Dict, List
from ..database import utc_now_iso
from ..services.gemini_service import analyze_with_gemini, is_gemini_configured

SEVERITY_WEIGHTS = {
    "Critical": 25,
    "High": 15,
    "Medium": 8,
    "Low": 3,
}


class RiskAnalysisAgent:
    agent_id = "risk-agent"
    name = "Risk Analysis Agent"

    async def run(self, project_id: str, project_name: str, findings: List[Dict[str, Any]]) -> Dict[str, Any]:
        counts = {"Critical": 0, "High": 0, "Medium": 0, "Low": 0}
        raw_penalty = 0

        for f in findings:
            sev = f.get("severity", "Low")
            if sev not in counts:
                sev = "Low"
            counts[sev] += 1
            if f.get("status", "open") != "fixed":
                raw_penalty += SEVERITY_WEIGHTS.get(sev, 3)

        overall_risk_score = min(100, raw_penalty)
        security_score = max(0, 100 - overall_risk_score)

        if overall_risk_score >= 70:
            risk_level = "Critical"
        elif overall_risk_score >= 40:
            risk_level = "High"
        elif overall_risk_score >= 15:
            risk_level = "Medium"
        else:
            risk_level = "Low"

        ai_result = None
        if findings and is_gemini_configured():
            ai_result = await analyze_with_gemini(project_name, findings, counts, overall_risk_score)

        if ai_result:
            executive_summary = ai_result.get("executive_summary", "")
            recommendations = ai_result.get("recommendations", [])
            finding_notes = ai_result.get("finding_notes", {})
            ai_powered = True
            ai_provider = "Google Gemini"
        else:
            ai_powered = False
            ai_provider = "Rule-Based Risk Engine"
            if not findings:
                executive_summary = (
                    f"No exposed secrets or hardcoded credentials were detected in '{project_name}'. "
                    "The project currently maintains a clean credential hygiene posture."
                )
                recommendations = [
                    "Maintain pre-commit secret scanning hooks in developer environments.",
                    "Ensure .env and private key patterns remain listed in .gitignore.",
                    "Continue periodic dependency and credential audits before releases.",
                ]
            else:
                executive_summary = (
                    f"Detected {len(findings)} potential secret exposures in '{project_name}' "
                    f"({counts['Critical']} Critical, {counts['High']} High, {counts['Medium']} Medium, {counts['Low']} Low). "
                    "Immediate credential rotation and environment-variable refactoring are recommended."
                )
                recommendations = [
                    "Rotate all Critical and High severity API keys and tokens immediately.",
                    "Replace hardcoded secrets with os.environ.get() or process.env lookups.",
                    "Add .env, .env.local, and key files (*.pem, *.key) to .gitignore.",
                    "Provide a sanitized .env.example template for local development.",
                    "Re-run SecureCode AI verification after applying approved remediations.",
                ]
            finding_notes = {}

        explanations = []
        for f in findings:
            fid = f["id"]
            note = finding_notes.get(fid) or (
                f"{f['category']} detected in {f['file_path']} at line {f['line_number']}. "
                f"Severity is classified as {f['severity']} due to potential unauthorized access if exposed."
            )
            explanations.append({
                "finding_id": fid,
                "file_path": f["file_path"],
                "line_number": f["line_number"],
                "category": f["category"],
                "severity": f["severity"],
                "redacted_value": f["redacted_value"],
                "explanation": note,
            })

        return {
            "project_id": project_id,
            "overall_risk_score": overall_risk_score,
            "security_score": security_score,
            "risk_level": risk_level,
            "severity_counts": counts,
            "ai_powered": ai_powered,
            "ai_provider": ai_provider,
            "executive_summary": executive_summary,
            "finding_explanations": explanations,
            "recommendations": recommendations,
            "analyzed_at": utc_now_iso(),
        }
