import time
from collections import defaultdict
from fastapi import APIRouter, Depends, HTTPException, Request, status
from app.auth import create_access_token, require_admin, verify_credentials, verify_password
from app.db import get_connection
from app.schemas import AdminUserOut, LoginRequest, LoginResponse

router = APIRouter(prefix="/auth", tags=["auth"])

MAX_FAILED_ATTEMPTS = 10
WINDOW_SECONDS = 300
_failed_attempts: dict[str, list[float]] = defaultdict(list)


def _prune_attempts(ip: str, now: float) -> list[float]:
    recent = [ts for ts in _failed_attempts[ip] if now - ts < WINDOW_SECONDS]
    _failed_attempts[ip] = recent
    return recent


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest, request: Request):
    client_ip = request.client.host if request.client else "unknown"
    now = time.time()
    recent = _prune_attempts(client_ip, now)
    if len(recent) >= MAX_FAILED_ATTEMPTS:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many failed login attempts. Please wait a few minutes and try again.",
        )

    email_or_user = payload.username.strip()
    if verify_credentials(email_or_user, payload.password):
        _failed_attempts.pop(client_ip, None)
        token = create_access_token(email_or_user, role="super_admin", name="Super Admin")
        return LoginResponse(
            access_token=token,
            username=email_or_user,
            role="super_admin",
            name="Super Admin",
        )

    with get_connection() as conn:
        agent = conn.execute(
            "SELECT * FROM agents WHERE LOWER(email) = ?", (email_or_user.lower(),)
        ).fetchone()

    if agent and agent["active"] and verify_password(payload.password, agent["password_hash"], agent["salt"]):
        _failed_attempts.pop(client_ip, None)
        token = create_access_token(agent["email"], role="agent", name=agent["name"])
        return LoginResponse(
            access_token=token,
            username=agent["email"],
            role="agent",
            name=agent["name"],
            id=agent["id"],
        )

    _failed_attempts[client_ip].append(now)
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid email or password.",
    )


@router.get("/me", response_model=AdminUserOut)
def me(principal: dict = Depends(require_admin)):
    return AdminUserOut(
        username=principal["username"],
        role=principal["role"],
        name=principal["name"],
        id=principal.get("id"),
    )
