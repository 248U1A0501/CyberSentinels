from pathlib import Path
from typing import Any, Dict, List
from ..config import EXTRACTED_DIR
from ..database import store, utc_now_iso
from .scanner_agent import ScannerAgent
from .risk_agent import RiskAnalysisAgent
from .fix_agent import FixSuggestionAgent
from .verification_agent import VerificationAgent


def _update_agent_state(
    agent_id: str,
    status: str,
    task_description: str,
    progress: int,
    completed_task: str = "",
    log_message: str = "",
):
    def _mutate(data: Dict[str, Any]):
        for ag in data.get("agents", []):
            if ag["id"] == agent_id:
                ag["status"] = status
                ag["task_description"] = task_description
                ag["progress"] = progress
                ag["last_updated"] = utc_now_iso()
                if completed_task:
                    ag["completed_tasks"] = ([completed_task] + ag.get("completed_tasks", []))[:10]
                break
        if log_message:
            logs = data.get("agent_logs", [])
            logs.insert(0, {
                "agent_id": agent_id,
                "message": log_message,
                "timestamp": utc_now_iso(),
            })
            data["agent_logs"] = logs[:50]

    store.update(_mutate)


async def run_scan_pipeline(project_id: str) -> Dict[str, Any]:
    """
    Executes: Scanner Agent -> Risk Analysis Agent -> Fix Suggestion Agent.
    Pauses Verification Agent in 'awaiting_approval' state until user approves fixes.
    """
    data = store.read()
    project = next((p for p in data["projects"] if p["id"] == project_id), None)
    if not project:
        raise ValueError("Project not found")

    project_dir = EXTRACTED_DIR / project_id
    if not project_dir.exists():
        raise ValueError("Extracted project files not found")

    # 1. Scanner Agent
    _update_agent_state(
        "scanner-agent",
        "running",
        f"Scanning '{project['name']}' for hardcoded secrets and credentials...",
        40,
        log_message=f"Scanner Agent started scanning {project['name']}",
    )
    scanner = ScannerAgent()
    findings, detector_used, files_scanned = scanner.run(project_dir, project_id)

    _update_agent_state(
        "scanner-agent",
        "completed",
        f"Completed scan of {files_scanned} files using {detector_used}. Found {len(findings)} potential secret(s).",
        100,
        completed_task=f"Scanned {project['name']}: {len(findings)} finding(s) in {files_scanned} files",
        log_message=f"Scanner Agent found {len(findings)} issue(s) in {project['name']}",
    )

    # 2. Risk Analysis Agent
    _update_agent_state(
        "risk-agent",
        "running",
        f"Classifying severity and computing risk score for {len(findings)} finding(s)...",
        50,
        log_message=f"Risk Analysis Agent evaluating {project['name']}",
    )
    risk_agent = RiskAnalysisAgent()
    risk_analysis = await risk_agent.run(project_id, project["name"], findings)

    _update_agent_state(
        "risk-agent",
        "completed",
        f"Risk assessment complete ({risk_analysis['ai_provider']}). Security Score: {risk_analysis['security_score']}/100.",
        100,
        completed_task=f"Analyzed {project['name']}: Risk {risk_analysis['risk_level']} (Score {risk_analysis['security_score']}/100)",
        log_message=f"Risk Analysis Agent scored {project['name']} at {risk_analysis['security_score']}/100",
    )

    # 3. Fix Suggestion Agent
    _update_agent_state(
        "fix-agent",
        "running",
        f"Generating environment-variable refactors for {len(findings)} finding(s)...",
        60,
        log_message=f"Fix Suggestion Agent preparing remediation patches for {project['name']}",
    )
    fix_agent = FixSuggestionAgent()
    fixes = fix_agent.run(project_id, findings)

    if fixes:
        _update_agent_state(
            "fix-agent",
            "awaiting_approval",
            f"Prepared {len(fixes)} fix suggestion(s). Awaiting user approval before modifying files.",
            90,
            completed_task=f"Generated {len(fixes)} remediation proposal(s) for {project['name']}",
            log_message=f"Fix Suggestion Agent generated {len(fixes)} fix(es); awaiting user approval",
        )
        _update_agent_state(
            "verification-agent",
            "awaiting_approval",
            "Waiting for user to approve or reject proposed fixes before re-scanning.",
            0,
        )
    else:
        _update_agent_state(
            "fix-agent",
            "completed",
            "No remediations required for this project.",
            100,
            completed_task=f"Verified {project['name']} requires no secret patches",
        )
        _update_agent_state(
            "verification-agent",
            "completed",
            "Project is clean; no verification patches pending.",
            100,
            completed_task=f"Confirmed {project['name']} clean (100/100)",
        )

    def _save(state: Dict[str, Any]):
        state["findings"] = [f for f in state["findings"] if f["project_id"] != project_id] + findings
        state["fixes"] = [fx for fx in state["fixes"] if fx["project_id"] != project_id] + fixes
        state["risk_analyses"][project_id] = risk_analysis
        for p in state["projects"]:
            if p["id"] == project_id:
                p["status"] = "scanned"
                p["scanned_at"] = utc_now_iso()
                p["findings_count"] = len(findings)
                p["critical_count"] = risk_analysis["severity_counts"]["Critical"]
                p["security_score"] = risk_analysis["security_score"]
                p["detector_used"] = detector_used
                p["files_scanned"] = files_scanned
                break

    store.update(_save)

    return {
        "project_id": project_id,
        "findings_count": len(findings),
        "security_score": risk_analysis["security_score"],
        "detector_used": detector_used,
        "risk_analysis": risk_analysis,
        "fixes_count": len(fixes),
    }


def run_verification_pipeline(project_id: str) -> Dict[str, Any]:
    data = store.read()
    project = next((p for p in data["projects"] if p["id"] == project_id), None)
    if not project:
        raise ValueError("Project not found")

    project_dir = EXTRACTED_DIR / project_id
    if not project_dir.exists():
        raise ValueError("Extracted project files not found")

    prev_findings = [f for f in data["findings"] if f["project_id"] == project_id]
    approved_fixes = [
        fx for fx in data["fixes"] if fx["project_id"] == project_id and fx.get("status") == "approved"
    ]
    prev_score = project.get("security_score", 100)

    _update_agent_state(
        "verification-agent",
        "running",
        f"Rescanning '{project['name']}' to verify approved remediations...",
        60,
        log_message=f"Verification Agent rescanning {project['name']}",
    )

    verifier = VerificationAgent()
    result = verifier.run(
        project_dir=project_dir,
        project_id=project_id,
        project_name=project["name"],
        previous_findings=prev_findings,
        approved_fixes=approved_fixes,
        previous_security_score=prev_score,
    )

    _update_agent_state(
        "verification-agent",
        "completed",
        f"Verification complete: {result['resolved_count']} resolved, {result['remaining_count']} remaining. Final Score: {result['final_security_score']}/100.",
        100,
        completed_task=f"Verified {project['name']}: {result['resolved_count']}/{result['previous_findings_count']} resolved",
        log_message=f"Verification Agent finished {project['name']}: {result['status']} ({result['final_security_score']}/100)",
    )

    resolved_ids = {rf["id"] for rf in result["resolved_findings"]}

    def _save(state: Dict[str, Any]):
        state["verifications"][project_id] = result
        for f in state["findings"]:
            if f["project_id"] == project_id and f["id"] in resolved_ids:
                f["status"] = "fixed"
        for p in state["projects"]:
            if p["id"] == project_id:
                p["security_score"] = result["final_security_score"]
                p["resolved_count"] = result["resolved_count"]
                p["status"] = "verified"
                break

    store.update(_save)
    return result
