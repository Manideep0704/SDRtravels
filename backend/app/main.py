import os
from pathlib import Path
from dotenv import load_dotenv
from contextlib import asynccontextmanager

load_dotenv(Path(__file__).resolve().parent.parent / ".env", override=False)

from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.auth import require_admin, require_super_admin
from app.db import UPLOAD_DIR, USING_POSTGRES, get_uploaded_file, init_db
from app.email_service import send_email_with_status
from app.routers import agents, auth, bookings, inquiries, offers, packages, transfers


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="SDR Tours and Travels API",
    version="0.1.0",
    lifespan=lifespan,
)

cors_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "https://sdrtravels.shop,https://www.sdrtravels.shop,http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


@app.get("/api/v1/health")
def health():
    return {
        "status": "ok",
        "dbBackend": "postgres" if USING_POSTGRES else "sqlite",
        "emailConfigured": bool(
            os.getenv("EMAIL_WEBHOOK_URL", "").strip()
            or os.getenv("RESEND_API_KEY", "").strip()
            or os.getenv("SMTP_PASSWORD", "").strip()
        ),
    }


@app.post("/api/v1/email/test")
def test_email(to: str = "", super_admin: dict = Depends(require_super_admin)):
    recipient = to.strip() or super_admin["username"]
    ok, detail = send_email_with_status(
        recipient,
        "SDR Travels — Test Email",
        "This is a test email from SDR Tours and Travels.",
        "<p>This is a <strong>test email</strong> from SDR Tours and Travels.</p>",
    )
    return {"sent": ok, "to": recipient, "detail": detail}


app.include_router(auth.router, prefix="/api/v1")
app.include_router(agents.router, prefix="/api/v1")
app.include_router(packages.router, prefix="/api/v1")
app.include_router(bookings.router, prefix="/api/v1")
app.include_router(transfers.router, prefix="/api/v1")
app.include_router(offers.router, prefix="/api/v1")
app.include_router(inquiries.router, prefix="/api/v1")

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


_upload_bearer = HTTPBearer(auto_error=False)


@app.get("/uploads/{filename}")
def serve_upload(
    filename: str,
    creds: HTTPAuthorizationCredentials = Depends(_upload_bearer),
):
    if "/" in filename or "\\" in filename or ".." in filename:
        raise HTTPException(status_code=400, detail="Invalid filename")
    # Protect driver KYC documents (RC, DL, Fitness, Permit) for Super Admin only
    if filename.startswith("agent_"):
        principal = require_admin(creds)
        require_super_admin(principal)
    found = get_uploaded_file(filename)
    if not found:
        raise HTTPException(status_code=404, detail="File not found")
    data, content_type = found
    return Response(content=data, media_type=content_type)
