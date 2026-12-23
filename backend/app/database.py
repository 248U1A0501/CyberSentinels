import json
import threading
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from .config import STORE_FILE, MONGODB_URI, MONGODB_DB

_lock = threading.Lock()


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _default_agents() -> List[Dict[str, Any]]:
    now = utc_now_iso()
    return [
        {
            "id": "scanner-agent",
            "name": "Scanner Agent",
            "role": "Secret & Credential Discovery",
            "status": "idle",
            "task_description": "Ready to inspect uploaded project archives for exposed API keys, tokens, and credentials.",
            "progress": 0,
            "completed_tasks": [],
            "last_updated": now,
        },
        {
            "id": "risk-agent",
            "name": "Risk Analysis Agent",
            "role": "Severity Classification & Impact Scoring",
            "status": "idle",
            "task_description": "Awaiting scanner output to evaluate exploitability, blast radius, and security score.",
            "progress": 0,
            "completed_tasks": [],
            "last_updated": now,
        },
        {
            "id": "fix-agent",
            "name": "Fix Suggestion Agent",
            "role": "Remediation & Safe Refactoring",
            "status": "idle",
            "task_description": "Awaiting risk analysis to generate environment-variable refactors and .gitignore rules.",
            "progress": 0,
            "completed_tasks": [],
            "last_updated": now,
        },
        {
            "id": "verification-agent",
            "name": "Verification Agent",
            "role": "Post-Fix Rescan & Compliance Check",
            "status": "idle",
            "task_description": "Awaiting user-approved fixes to rescan files and confirm vulnerability resolution.",
            "progress": 0,
            "completed_tasks": [],
            "last_updated": now,
        },
    ]


def _initial_store() -> Dict[str, Any]:
    return {
        "users": [
            {
                "id": "demo-user-1",
                "full_name": "Alex Mercer",
                "email": "demo@securecode.ai",
                "password_hash": "demo1234",  # Demo-only credential
                "organization": "Cyber Sentinels Demo Org",
                "role": "Lead Security Engineer",
                "created_at": utc_now_iso(),
            }
        ],
        "projects": [],
        "findings": [],
        "risk_analyses": {},
        "fixes": [],
        "verifications": {},
        "agents": _default_agents(),
        "agent_logs": [],
        "settings": {
            "theme": "dark-cyber",
            "auto_analyze": True,
        },
    }


class DataStore:
    def __init__(self):
        self.mongo_client = None
        self.mongo_db = None
        self.use_mongo = False

        if MONGODB_URI:
            try:
                from pymongo import MongoClient
                client = MongoClient(MONGODB_URI, serverSelectionTimeoutMS=2000)
                client.admin.command("ping")
                self.mongo_client = client
                self.mongo_db = client[MONGODB_DB]
                self.use_mongo = True
            except Exception:
                self.use_mongo = False

        if not STORE_FILE.exists():
            self._write_file(_initial_store())

    def _read_file(self) -> Dict[str, Any]:
        if not STORE_FILE.exists():
            data = _initial_store()
            self._write_file(data)
            return data
        with open(STORE_FILE, "r", encoding="utf-8") as f:
            return json.load(f)

    def _write_file(self, data: Dict[str, Any]) -> None:
        with open(STORE_FILE, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)

    def read(self) -> Dict[str, Any]:
        with _lock:
            if self.use_mongo:
                doc = self.mongo_db["state"].find_one({"_id": "main"})
                if not doc:
                    init = _initial_store()
                    self.mongo_db["state"].insert_one({"_id": "main", **init})
                    return init
                doc.pop("_id", None)
                return doc
            return self._read_file()

    def write(self, data: Dict[str, Any]) -> None:
        with _lock:
            if self.use_mongo:
                self.mongo_db["state"].replace_one({"_id": "main"}, {"_id": "main", **data}, upsert=True)
            else:
                self._write_file(data)

    def update(self, fn):
        with _lock:
            if self.use_mongo:
                doc = self.mongo_db["state"].find_one({"_id": "main"})
                if not doc:
                    doc = _initial_store()
                else:
                    doc.pop("_id", None)
                result = fn(doc)
                self.mongo_db["state"].replace_one({"_id": "main"}, {"_id": "main", **doc}, upsert=True)
                return result
            else:
                data = self._read_file()
                result = fn(data)
                self._write_file(data)
                return result


store = DataStore()
