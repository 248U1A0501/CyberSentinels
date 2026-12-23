from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routes import analysis, auth, fixes, projects, reports, system, verification

app = FastAPI(
    title="SecureCode AI API",
    description="Autonomous Software Security & Data Leak Prevention System",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(projects.router)
app.include_router(analysis.router)
app.include_router(fixes.router)
app.include_router(verification.router)
app.include_router(reports.router)
app.include_router(system.router)


@app.get("/")
def root():
    return {
        "name": "SecureCode AI",
        "tagline": "Secure Your Code. Protect Your Future.",
        "docs": "/docs",
    }
