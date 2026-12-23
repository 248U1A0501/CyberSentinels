from typing import List, Optional, Dict, Any
from pydantic import BaseModel, EmailStr, Field


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=4)
    remember_me: bool = False


class SignupRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=6)
    organization: Optional[str] = "Independent Developer"


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class AuthResponse(BaseModel):
    token: str
    user: Dict[str, Any]
    demo_mode: bool = True
    message: str


class Finding(BaseModel):
    id: str
    project_id: str
    file_path: str
    line_number: int
    category: str
    severity: str  # Critical, High, Medium, Low
    redacted_value: str
    rule_id: str
    recommended_action: str
    code_snippet_redacted: str
    status: str = "open"  # open, fixed, ignored
    detector: str = "rule-engine"


class FixSuggestion(BaseModel):
    id: str
    finding_id: str
    project_id: str
    file_path: str
    line_number: int
    category: str
    severity: str
    env_var_name: str
    why_it_matters: str
    recommended_solution: str
    before_code: str
    after_code: str
    env_example_addition: str
    gitignore_addition: str
    status: str = "pending"  # pending, approved, rejected
    applied_at: Optional[str] = None
    backup_path: Optional[str] = None


class AgentState(BaseModel):
    id: str
    name: str
    role: str
    status: str  # idle, running, completed, awaiting_approval, error
    task_description: str
    progress: int  # 0 to 100
    completed_tasks: List[str] = []
    last_updated: str


class RiskAnalysisSummary(BaseModel):
    project_id: str
    overall_risk_score: int  # 0-100 (higher = riskier)
    security_score: int  # 0-100 (100 = safest)
    risk_level: str
    severity_counts: Dict[str, int]
    ai_powered: bool
    ai_provider: str
    executive_summary: str
    finding_explanations: List[Dict[str, Any]]
    recommendations: List[str]
    analyzed_at: str


class VerificationResult(BaseModel):
    project_id: str
    project_name: str
    previous_findings_count: int
    approved_fixes_count: int
    resolved_count: int
    remaining_count: int
    verification_progress: int
    status: str  # verified_clean, partially_resolved, issues_remaining
    previous_security_score: int
    final_security_score: int
    resolved_findings: List[Dict[str, Any]]
    remaining_findings: List[Dict[str, Any]]
    verified_at: str
