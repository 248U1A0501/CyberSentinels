import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent
ENV_PATH = BASE_DIR.parent / ".env"
if ENV_PATH.exists():
    load_dotenv(ENV_PATH)
elif (BASE_DIR / ".env").exists():
    load_dotenv(BASE_DIR / ".env")

DATA_DIR = BASE_DIR / "data"
UPLOADS_DIR = DATA_DIR / "uploads"
EXTRACTED_DIR = DATA_DIR / "extracted"
BACKUPS_DIR = DATA_DIR / "backups"
REPORTS_DIR = DATA_DIR / "reports"
STORE_FILE = DATA_DIR / "store.json"

for d in [DATA_DIR, UPLOADS_DIR, EXTRACTED_DIR, BACKUPS_DIR, REPORTS_DIR]:
    d.mkdir(parents=True, exist_ok=True)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.0-flash").strip()
MONGODB_URI = os.getenv("MONGODB_URI", "").strip()
MONGODB_DB = os.getenv("MONGODB_DB", "securecode_ai").strip()
AUTH_SECRET = os.getenv("AUTH_SECRET", "securecode-ai-demo-secret").strip()

# Safe ZIP extraction limits
MAX_ZIP_SIZE_BYTES = 25 * 1024 * 1024  # 25 MB
MAX_EXTRACTED_SIZE_BYTES = 50 * 1024 * 1024  # 50 MB
MAX_FILE_COUNT = 1500
ALLOWED_EXTENSIONS = {".zip"}
