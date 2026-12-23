from fastapi import APIRouter
from pydantic import BaseModel
from ..database import store
from ..services.gemini_service import is_gemini_configured
from ..services.scanner_service import gitleaks_available

router = APIRouter(prefix="/api", tags=["System"])


class SettingsUpdate(BaseModel):
    theme: str = "dark-cyber"
    auto_analyze: bool = True


@router.get("/health")
def health():
    return {
        "status": "online",
        "service": "SecureCode AI Backend",
        "database": "mongodb" if store.use_mongo else "local-json-fallback",
        "gemini_configured": is_gemini_configured(),
        "gitleaks_available": gitleaks_available(),
    }


@router.get("/dashboard")
def get_dashboard():
    data = store.read()
    projects = data.get("projects", [])
    findings = data.get("findings", [])

    if not projects:
        # Clearly labelled demo metrics when no real project has been scanned yet
        return {
            "is_demo_data": True,
            "stats": {
                "total_projects": 4,
                "secrets_detected": 14,
                "critical_risks": 4,
                "resolved_issues": 11,
                "security_score": 84,
            },
            "risk_distribution": [
                {"name": "Critical", "value": 4, "color": "#FF4D6D"},
                {"name": "High", "value": 5, "color": "#FF9F1C"},
                {"name": "Medium", "value": 3, "color": "#386BFF"},
                {"name": "Low", "value": 2, "color": "#00E5FF"},
            ],
            "scan_activity": [
                {"day": "Mon", "scans": 2, "findings": 5},
                {"day": "Tue", "scans": 4, "findings": 8},
                {"day": "Wed", "scans": 3, "findings": 3},
                {"day": "Thu", "scans": 5, "findings": 6},
                {"day": "Fri", "scans": 4, "findings": 2},
            ],
            "recent_alerts": [
                {
                    "id": "demo-a1",
                    "severity": "Critical",
                    "title": "Demo: AWS Access Key detected in config/aws.py",
                    "time": "Sample Data",
                },
                {
                    "id": "demo-a2",
                    "severity": "High",
                    "title": "Demo: Stripe Secret Key exposed in payments/client.js",
                    "time": "Sample Data",
                },
                {
                    "id": "demo-a3",
                    "severity": "Medium",
                    "title": "Demo: Database password literal in db/connect.py",
                    "time": "Sample Data",
                },
            ],
            "recent_scans": [
                {
                    "id": "demo-p1",
                    "name": "fintech-gateway-demo",
                    "status": "verified",
                    "findings_count": 6,
                    "security_score": 92,
                    "uploaded_at": "Demo Sample",
                },
                {
                    "id": "demo-p2",
                    "name": "ai-chatbot-starter-demo",
                    "status": "scanned",
                    "findings_count": 5,
                    "security_score": 74,
                    "uploaded_at": "Demo Sample",
                },
            ],
        }

    sev_counts = {"Critical": 0, "High": 0, "Medium": 0, "Low": 0}
    resolved_issues = 0
    for f in findings:
        sev = f.get("severity", "Low")
        if sev in sev_counts:
            sev_counts[sev] += 1
        if f.get("status") == "fixed":
            resolved_issues += 1

    avg_score = round(sum(p.get("security_score", 100) for p in projects) / max(1, len(projects)))

    recent_alerts = [
        {
            "id": f["id"],
            "severity": f["severity"],
            "title": f"{f['category']} in {f['file_path']}:{f['line_number']}",
            "time": "Live Scan",
        }
        for f in findings[:6]
    ]

    scan_activity = [
        {
            "day": p["name"][:12],
            "scans": p.get("files_scanned", 1),
            "findings": p.get("findings_count", 0),
        }
        for p in projects[:6]
    ]

    return {
        "is_demo_data": False,
        "stats": {
            "total_projects": len(projects),
            "secrets_detected": len(findings),
            "critical_risks": sev_counts["Critical"],
            "resolved_issues": resolved_issues,
            "security_score": avg_score,
        },
        "risk_distribution": [
            {"name": "Critical", "value": sev_counts["Critical"], "color": "#FF4D6D"},
            {"name": "High", "value": sev_counts["High"], "color": "#FF9F1C"},
            {"name": "Medium", "value": sev_counts["Medium"], "color": "#386BFF"},
            {"name": "Low", "value": sev_counts["Low"], "color": "#00E5FF"},
        ],
        "scan_activity": scan_activity,
        "recent_alerts": recent_alerts,
        "recent_scans": projects[:6],
    }


@router.get("/agents/activity")
def get_agents_activity():
    data = store.read()
    return {
        "agents": data.get("agents", []),
        "logs": data.get("agent_logs", [])[:20],
    }


@router.get("/settings")
def get_settings():
    data = store.read()
    return {
        "settings": data.get("settings", {"theme": "dark-cyber", "auto_analyze": True}),
        "status": {
            "backend": "connected",
            "database": "MongoDB Connected" if store.use_mongo else "Local JSON Store (Fallback)",
            "gemini": "Configured (Active)" if is_gemini_configured() else "Not Configured (Rule-Based Fallback Active)",
            "scanner": "Gitleaks + Rule Engine" if gitleaks_available() else "Safe Python Rule Engine (Fallback)",
        },
    }


@router.patch("/settings")
def update_settings(payload: SettingsUpdate):
    def _save(data):
        data["settings"] = payload.model_dump()
        return data["settings"]

    updated = store.update(_save)
    return {"settings": updated, "message": "Settings updated."}
