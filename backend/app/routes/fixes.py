from fastapi import APIRouter, HTTPException
from ..database import store, utc_now_iso
from ..services.fix_service import apply_approved_fix

router = APIRouter(prefix="/api/projects/{project_id}/fixes", tags=["Fixes"])


@router.get("")
def list_fixes(project_id: str):
    data = store.read()
    project = next((p for p in data["projects"] if p["id"] == project_id), None)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    fixes = [fx for fx in data["fixes"] if fx["project_id"] == project_id]
    return {"project": project, "fixes": fixes}


@router.post("/{fix_id}/approve")
def approve_fix(project_id: str, fix_id: str):
    data = store.read()
    fix = next(
        (fx for fx in data["fixes"] if fx["project_id"] == project_id and fx["id"] == fix_id),
        None,
    )
    if not fix:
        raise HTTPException(status_code=404, detail="Fix suggestion not found.")
    if fix["status"] == "approved":
        return {"fix": fix, "message": "Fix already approved and applied."}

    ok, backup_path, msg = apply_approved_fix(project_id, fix)
    if not ok:
        raise HTTPException(status_code=400, detail=msg)

    def _update(state):
        updated = None
        for fx in state["fixes"]:
            if fx["id"] == fix_id and fx["project_id"] == project_id:
                fx["status"] = "approved"
                fx["applied_at"] = utc_now_iso()
                fx["backup_path"] = backup_path
                updated = fx
                break
        for ag in state.get("agents", []):
            if ag["id"] == "fix-agent":
                ag["status"] = "completed"
                ag["progress"] = 100
                ag["task_description"] = f"Applied approved fix for {fix['file_path']} (backup created)."
                ag["last_updated"] = utc_now_iso()
                break
        return updated

    updated_fix = store.update(_update)
    return {"fix": updated_fix, "message": msg}


@router.post("/{fix_id}/reject")
def reject_fix(project_id: str, fix_id: str):
    def _update(state):
        updated = None
        for fx in state["fixes"]:
            if fx["id"] == fix_id and fx["project_id"] == project_id:
                if fx["status"] == "approved":
                    raise HTTPException(status_code=400, detail="Cannot reject an already applied fix.")
                fx["status"] = "rejected"
                updated = fx
                break
        if not updated:
            raise HTTPException(status_code=404, detail="Fix suggestion not found.")
        return updated

    updated_fix = store.update(_update)
    return {"fix": updated_fix, "message": "Fix suggestion rejected. No files were modified."}
