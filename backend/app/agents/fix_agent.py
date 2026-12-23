import uuid
from typing import Any, Dict, List
from ..services.fix_service import build_fix_example


class FixSuggestionAgent:
    agent_id = "fix-agent"
    name = "Fix Suggestion Agent"

    def run(self, project_id: str, findings: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        fixes: List[Dict[str, Any]] = []
        for f in findings:
            details = build_fix_example(f)
            fixes.append({
                "id": f"fix-{uuid.uuid4().hex[:8]}",
                "finding_id": f["id"],
                "project_id": project_id,
                "file_path": f["file_path"],
                "line_number": f["line_number"],
                "category": f["category"],
                "severity": f["severity"],
                "env_var_name": details["env_var_name"],
                "why_it_matters": details["why_it_matters"],
                "recommended_solution": details["recommended_solution"],
                "before_code": details["before_code"],
                "after_code": details["after_code"],
                "env_example_addition": details["env_example_addition"],
                "gitignore_addition": details["gitignore_addition"],
                "status": "pending",
                "applied_at": None,
                "backup_path": None,
            })
        return fixes
