from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from ..database import store
from ..services.report_service import generate_csv_report, generate_pdf_report

router = APIRouter(prefix="/api/projects/{project_id}/report", tags=["Reports"])


def _gather_report_data(project_id: str):
    data = store.read()
    project = next((p for p in data["projects"] if p["id"] == project_id), None)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    findings = [f for f in data["findings"] if f["project_id"] == project_id]
    fixes = [fx for fx in data["fixes"] if fx["project_id"] == project_id]
    risk_analysis = data.get("risk_analyses", {}).get(project_id, {})
    verification = data.get("verifications", {}).get(project_id, {})
    return project, findings, fixes, risk_analysis, verification


@router.get("/csv")
def download_csv_report(project_id: str):
    project, findings, fixes, risk_analysis, verification = _gather_report_data(project_id)
    csv_text = generate_csv_report(project, findings, fixes, risk_analysis, verification)
    filename = f"securecode-report-{project['name']}.csv"
    return Response(
        content=csv_text,
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/pdf")
def download_pdf_report(project_id: str):
    project, findings, fixes, risk_analysis, verification = _gather_report_data(project_id)
    pdf_bytes = generate_pdf_report(project, findings, fixes, risk_analysis, verification)
    filename = f"securecode-report-{project['name']}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
