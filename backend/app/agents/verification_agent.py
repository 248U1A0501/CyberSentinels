from pathlib import Path
from typing import Any, Dict, List
from ..database import utc_now_iso
from ..services.scanner_service import scan_project_directory
from .risk_agent import SEVERITY_WEIGHTS


class VerificationAgent:
    agent_id = "verification-agent"
    name = "Verification Agent"

    def run(
        self,
        project_dir: Path,
        project_id: str,
        project_name: str,
        previous_findings: List[Dict[str, Any]],
        approved_fixes: List[Dict[str, Any]],
        previous_security_score: int,
    ) -> Dict[str, Any]:
        new_findings, _, _ = scan_project_directory(project_dir, project_id)

        remaining_keys = {(nf["file_path"], nf["line_number"], nf["category"]) for nf in new_findings}
        resolved = []
        remaining = []

        for pf in previous_findings:
            key = (pf["file_path"], pf["line_number"], pf["category"])
            if key not in remaining_keys:
                resolved.append({
                    "id": pf["id"],
                    "file_path": pf["file_path"],
                    "line_number": pf["line_number"],
                    "category": pf["category"],
                    "severity": pf["severity"],
                    "redacted_value": pf["redacted_value"],
                    "status": "resolved",
                })
            else:
                remaining.append({
                    "id": pf["id"],
                    "file_path": pf["file_path"],
                    "line_number": pf["line_number"],
                    "category": pf["category"],
                    "severity": pf["severity"],
                    "redacted_value": pf["redacted_value"],
                    "status": "remaining",
                })

        # Also include any newly discovered findings
        prev_keys = {(pf["file_path"], pf["line_number"], pf["category"]) for pf in previous_findings}
        for nf in new_findings:
            key = (nf["file_path"], nf["line_number"], nf["category"])
            if key not in prev_keys:
                remaining.append({
                    "id": nf["id"],
                    "file_path": nf["file_path"],
                    "line_number": nf["line_number"],
                    "category": nf["category"],
                    "severity": nf["severity"],
                    "redacted_value": nf["redacted_value"],
                    "status": "remaining",
                })

        penalty = sum(SEVERITY_WEIGHTS.get(r["severity"], 5) for r in remaining)
        final_security_score = max(0, 100 - min(100, penalty))

        if len(remaining) == 0:
            status = "verified_clean"
        elif len(resolved) > 0:
            status = "partially_resolved"
        else:
            status = "issues_remaining"

        return {
            "project_id": project_id,
            "project_name": project_name,
            "previous_findings_count": len(previous_findings),
            "approved_fixes_count": len(approved_fixes),
            "resolved_count": len(resolved),
            "remaining_count": len(remaining),
            "verification_progress": 100,
            "status": status,
            "previous_security_score": previous_security_score,
            "final_security_score": final_security_score,
            "resolved_findings": resolved,
            "remaining_findings": remaining,
            "verified_at": utc_now_iso(),
        }
