from pathlib import Path
from typing import Any, Dict, List, Tuple
from ..services.scanner_service import scan_project_directory


class ScannerAgent:
    agent_id = "scanner-agent"
    name = "Scanner Agent"

    def run(self, project_dir: Path, project_id: str) -> Tuple[List[Dict[str, Any]], str, int]:
        findings, detector_used, files_scanned = scan_project_directory(project_dir, project_id)
        return findings, detector_used, files_scanned
