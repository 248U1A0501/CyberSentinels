from fastapi import APIRouter, HTTPException
from ..agents.risk_agent import RiskAnalysisAgent
from ..database import store

router = APIRouter(prefix="/api/projects/{project_id}", tags=["Analysis"])


@router.get("/findings")
def get_findings(project_id: str):
    data = store.read()
    project = next((p for p in data["projects"] if p["id"] == project_id), None)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    findings = [f for f in data["findings"] if f["project_id"] == project_id]
    return {"project": project, "findings": findings}


@router.get("/risk-analysis")
async def get_risk_analysis(project_id: str, refresh: bool = False):
    data = store.read()
    project = next((p for p in data["projects"] if p["id"] == project_id), None)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    existing = data.get("risk_analyses", {}).get(project_id)
    if existing and not refresh:
        return {"project": project, "analysis": existing}

    findings = [f for f in data["findings"] if f["project_id"] == project_id]
    agent = RiskAnalysisAgent()
    analysis = await agent.run(project_id, project["name"], findings)

    def _save(state):
        state["risk_analyses"][project_id] = analysis

    store.update(_save)
    return {"project": project, "analysis": analysis}
