import shutil
import uuid
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from ..agents.orchestrator import run_scan_pipeline
from ..config import BACKUPS_DIR, EXTRACTED_DIR, UPLOADS_DIR
from ..database import store, utc_now_iso
from ..services.zip_service import save_and_extract_zip, save_project_file

router = APIRouter(prefix="/api/projects", tags=["Projects"])


@router.get("")
def list_projects():
    data = store.read()
    projects = sorted(data.get("projects", []), key=lambda p: p.get("uploaded_at", ""), reverse=True)
    return {"projects": projects}


@router.post("/upload")
async def upload_project(
    file: UploadFile = File(...),
    authorized: bool = Form(True),
):
    if not authorized:
        raise HTTPException(
            status_code=403,
            detail="You must confirm authorization to scan this project.",
        )

    project_id = f"proj-{uuid.uuid4().hex[:8]}"
    if (file.filename or "").lower().endswith(".zip"):
        _, archive_size, file_count = await save_and_extract_zip(file, project_id)
    else:
        _, archive_size, file_count = await save_project_file(file, project_id)

    project_record = {
        "id": project_id,
        "name": (file.filename or "project.zip").rsplit(".", 1)[0],
        "filename": file.filename or "project.zip",
        "size_bytes": archive_size,
        "file_count": file_count,
        "files_scanned": 0,
        "status": "uploaded",
        "uploaded_at": utc_now_iso(),
        "scanned_at": None,
        "findings_count": 0,
        "critical_count": 0,
        "resolved_count": 0,
        "security_score": 100,
        "detector_used": "pending",
    }

    def _add(data):
        data["projects"].insert(0, project_record)

    store.update(_add)
    return {"project": project_record, "message": "Project uploaded and safely extracted."}


@router.get("/{project_id}")
def get_project(project_id: str):
    data = store.read()
    project = next((p for p in data["projects"] if p["id"] == project_id), None)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    return {"project": project}


@router.post("/{project_id}/scan")
async def scan_project(project_id: str):
    data = store.read()
    project = next((p for p in data["projects"] if p["id"] == project_id), None)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    try:
        result = await run_scan_pipeline(project_id)
        return result
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Scan failed: {str(e)}")


@router.delete("/{project_id}")
def delete_project(project_id: str):
    def _remove(data):
        before = len(data["projects"])
        data["projects"] = [p for p in data["projects"] if p["id"] != project_id]
        if len(data["projects"]) == before:
            raise HTTPException(status_code=404, detail="Project not found.")
        data["findings"] = [f for f in data["findings"] if f["project_id"] != project_id]
        data["fixes"] = [fx for fx in data["fixes"] if fx["project_id"] != project_id]
        data["risk_analyses"].pop(project_id, None)
        data["verifications"].pop(project_id, None)

    store.update(_remove)
    for path in [
        UPLOADS_DIR / f"{project_id}.zip",
        UPLOADS_DIR / f"{project_id}.upload",
        EXTRACTED_DIR / project_id,
        BACKUPS_DIR / project_id,
    ]:
        if path.is_file():
            path.unlink(missing_ok=True)
        elif path.is_dir():
            shutil.rmtree(path, ignore_errors=True)
    return {"ok": True, "deleted": project_id}
