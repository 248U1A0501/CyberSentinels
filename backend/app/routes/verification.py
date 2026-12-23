from fastapi import APIRouter, HTTPException
from ..agents.orchestrator import run_verification_pipeline
from ..database import store

router = APIRouter(prefix="/api/projects/{project_id}", tags=["Verification"])


@router.get("/verification")
def get_verification(project_id: str):
    data = store.read()
    project = next((p for p in data["projects"] if p["id"] == project_id), None)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    verification = data.get("verifications", {}).get(project_id)
    fixes = [fx for fx in data["fixes"] if fx["project_id"] == project_id]
    findings = [f for f in data["findings"] if f["project_id"] == project_id]
    return {
        "project": project,
        "verification": verification,
        "approved_fixes": [fx for fx in fixes if fx.get("status") == "approved"],
        "previous_findings": findings,
    }


@router.post("/verify")
def verify_project(project_id: str):
    data = store.read()
    project = next((p for p in data["projects"] if p["id"] == project_id), None)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    try:
        result = run_verification_pipeline(project_id)
        return {"verification": result}
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Verification failed: {str(e)}")
