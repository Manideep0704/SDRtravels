import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.db import get_connection

ADMIN_USERNAME = os.getenv("ADMIN_USERNAME", "sdrtravels.official@gmail.com")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "sdr2026")
AUTH_SECRET = os.getenv("AUTH_SECRET") or secrets.token_urlsafe(32)
TOKEN_TTL_SECONDS = 60 * 60 * 24  # 24 hours

_bearer = HTTPBearer(auto_error=False)


def _b64encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64decode(text: str) -> bytes:
    padding = "=" * (-len(text) % 4)
    return base64.urlsafe_b64decode((text + padding).encode("ascii"))


def hash_password(password: str, salt: str | None = None) -> tuple[str, str]:
    actual_salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), actual_salt.encode("utf-8"), 100_000
    )
    return digest.hex(), actual_salt


def verify_password(password: str, expected_hash: str, salt: str) -> bool:
    computed, _ = hash_password(password, salt)
    return hmac.compare_digest(computed, expected_hash)


def verify_credentials(username: str, password: str) -> bool:
    user_ok = hmac.compare_digest(username.strip().lower(), ADMIN_USERNAME.lower())
    pass_ok = hmac.compare_digest(password, ADMIN_PASSWORD)
    return user_ok and pass_ok


def create_access_token(username: str, role: str = "super_admin", name: str = "Super Admin") -> str:
    payload = {
        "sub": username,
        "role": role,
        "name": name,
        "exp": int(time.time()) + TOKEN_TTL_SECONDS,
    }
    encoded = _b64encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    sig = hmac.new(AUTH_SECRET.encode("utf-8"), encoded.encode("ascii"), hashlib.sha256).digest()
    return f"{encoded}.{_b64encode(sig)}"


def decode_access_token(token: str) -> dict:
    try:
        encoded, sig_b64 = token.split(".", 1)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token format")

    expected_sig = hmac.new(
        AUTH_SECRET.encode("utf-8"), encoded.encode("ascii"), hashlib.sha256
    ).digest()
    try:
        actual_sig = _b64decode(sig_b64)
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token signature")

    if not hmac.compare_digest(expected_sig, actual_sig):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token signature")

    try:
        payload = json.loads(_b64decode(encoded).decode("utf-8"))
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token payload")

    if int(payload.get("exp", 0)) < int(time.time()):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired, please sign in again")

    return payload


def require_admin(
    creds: HTTPAuthorizationCredentials = Depends(_bearer),
) -> dict:
    if not creds or creds.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )
    payload = decode_access_token(creds.credentials)
    username = str(payload.get("sub", ""))
    role = str(payload.get("role", ""))

    if role == "super_admin":
        if not hmac.compare_digest(username.lower(), ADMIN_USERNAME.lower()):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid session")
        return {"username": username, "role": "super_admin", "name": "Super Admin"}

    if role == "agent":
        with get_connection() as conn:
            agent = conn.execute(
                "SELECT id, name, email, active FROM agents WHERE LOWER(email) = ?",
                (username.lower(),),
            ).fetchone()
        if not agent or not agent["active"]:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Agent account disabled or removed",
            )
        return {"id": agent["id"], "username": agent["email"], "role": "agent", "name": agent["name"]}

    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid session role")


def require_super_admin(principal: dict = Depends(require_admin)) -> dict:
    if principal.get("role") != "super_admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Super Admin access required",
        )
    return principal
