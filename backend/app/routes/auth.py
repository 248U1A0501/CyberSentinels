import hashlib
import uuid
from fastapi import APIRouter, HTTPException
from ..database import store, utc_now_iso
from ..models.schemas import AuthResponse, ForgotPasswordRequest, LoginRequest, SignupRequest

router = APIRouter(prefix="/api/auth", tags=["Auth"])


def _make_token(email: str) -> str:
    raw = f"{email}:{uuid.uuid4().hex}"
    return "scai_demo_" + hashlib.sha256(raw.encode("utf-8")).hexdigest()[:32]


@router.post("/login", response_model=AuthResponse)
def login(req: LoginRequest):
    data = store.read()
    user = next((u for u in data["users"] if u["email"].lower() == req.email.lower()), None)
    if not user or user.get("password_hash") != req.password:
        raise HTTPException(status_code=401, detail="Invalid email or password. Try demo@securecode.ai / demo1234.")

    safe_user = {k: v for k, v in user.items() if k != "password_hash"}
    return AuthResponse(
        token=_make_token(user["email"]),
        user=safe_user,
        demo_mode=True,
        message="Signed in via Demo Authentication.",
    )


@router.post("/signup", response_model=AuthResponse)
def signup(req: SignupRequest):
    def _create(data):
        exists = any(u["email"].lower() == req.email.lower() for u in data["users"])
        if exists:
            raise HTTPException(status_code=409, detail="An account with this email already exists.")
        new_user = {
            "id": f"user-{uuid.uuid4().hex[:8]}",
            "full_name": req.full_name,
            "email": req.email,
            "password_hash": req.password,
            "organization": req.organization or "Independent Developer",
            "role": "Security Analyst",
            "created_at": utc_now_iso(),
        }
        data["users"].append(new_user)
        return new_user

    user = store.update(_create)
    safe_user = {k: v for k, v in user.items() if k != "password_hash"}
    return AuthResponse(
        token=_make_token(user["email"]),
        user=safe_user,
        demo_mode=True,
        message="Account created in Demo Authentication mode.",
    )


@router.post("/forgot-password")
def forgot_password(req: ForgotPasswordRequest):
    return {
        "ok": True,
        "demo_mode": True,
        "message": f"Demo mode: password reset instructions simulated for {req.email}. Use demo@securecode.ai / demo1234.",
    }
