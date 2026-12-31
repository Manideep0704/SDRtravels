import base64
import os
import secrets
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request, status
from app.auth import ADMIN_USERNAME, hash_password, require_super_admin
from app.db import get_connection, save_uploaded_file
from app.schemas import AgentCreate, AgentOut, AgentUpdate, ImageUploadIn, ImageUploadOut

router = APIRouter(prefix="/agents", tags=["agents"])

ALLOWED_DOC_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".pdf"}


def _clean_opt(val: str | None) -> str | None:
    if val is None:
        return None
    stripped = val.strip()
    return stripped or None


def _row_to_agent(row) -> AgentOut:
    keys = row.keys()
    return AgentOut(
        id=row["id"],
        name=row["name"],
        email=row["email"],
        active=bool(row["active"]),
        vehicleName=row["vehicle_name"] if "vehicle_name" in keys else None,
        vehicleNumber=row["vehicle_number"] if "vehicle_number" in keys else None,
        rcDocUrl=row["rc_doc_url"] if "rc_doc_url" in keys else None,
        dlDocUrl=row["dl_doc_url"] if "dl_doc_url" in keys else None,
        fitnessDocUrl=row["fitness_doc_url"] if "fitness_doc_url" in keys else None,
        permitDocUrl=row["permit_doc_url"] if "permit_doc_url" in keys else None,
        permitDetails=row["permit_details"] if "permit_details" in keys else None,
        createdAt=row["created_at"],
    )


@router.get("", response_model=list[AgentOut])
def list_agents(_super: dict = Depends(require_super_admin)):
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM agents ORDER BY id DESC").fetchall()
    return [_row_to_agent(r) for r in rows]


@router.post("/upload", response_model=ImageUploadOut, status_code=status.HTTP_201_CREATED)
def upload_agent_document(
    payload: ImageUploadIn,
    request: Request,
    _super: dict = Depends(require_super_admin),
):
    raw = payload.data
    if "," in raw and raw.startswith("data:"):
        raw = raw.split(",", 1)[1]
    try:
        decoded = base64.b64decode(raw, validate=True)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid base64 document data")
    if len(decoded) > 8 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Document must be under 8 MB")

    ext = os.path.splitext(payload.filename)[1].lower()
    if ext not in ALLOWED_DOC_EXTS:
        raise HTTPException(status_code=400, detail="Only JPG, PNG, WEBP, GIF, or PDF files are allowed")
    fname = f"agent_{secrets.token_hex(8)}{ext}"
    save_uploaded_file(fname, decoded)
    base = str(request.base_url).rstrip("/")
    return ImageUploadOut(url=f"{base}/uploads/{fname}")


@router.post("", response_model=AgentOut, status_code=status.HTTP_201_CREATED)
def create_agent(payload: AgentCreate, _super: dict = Depends(require_super_admin)):
    email_norm = str(payload.email).strip().lower()
    if email_norm == ADMIN_USERNAME.lower():
        raise HTTPException(status_code=409, detail="This email is reserved for Super Admin.")
    pw_hash, salt = hash_password(payload.password)
    created_at = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        existing = conn.execute(
            "SELECT id FROM agents WHERE LOWER(email) = ?", (email_norm,)
        ).fetchone()
        if existing:
            raise HTTPException(status_code=409, detail="An agent with this email already exists.")
        cur = conn.execute(
            """
            INSERT INTO agents (
                name, email, password_hash, salt, active,
                vehicle_name, vehicle_number, rc_doc_url, dl_doc_url,
                fitness_doc_url, permit_doc_url, permit_details, created_at
            )
            VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.name.strip(),
                email_norm,
                pw_hash,
                salt,
                _clean_opt(payload.vehicleName),
                _clean_opt(payload.vehicleNumber),
                _clean_opt(payload.rcDocUrl),
                _clean_opt(payload.dlDocUrl),
                _clean_opt(payload.fitnessDocUrl),
                _clean_opt(payload.permitDocUrl),
                _clean_opt(payload.permitDetails),
                created_at,
            ),
        )
        row = conn.execute("SELECT * FROM agents WHERE id = ?", (cur.lastrowid,)).fetchone()
    return _row_to_agent(row)


@router.patch("/{agent_id}", response_model=AgentOut)
def update_agent(
    agent_id: int,
    payload: AgentUpdate,
    _super: dict = Depends(require_super_admin),
):
    with get_connection() as conn:
        existing = conn.execute("SELECT * FROM agents WHERE id = ?", (agent_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Agent not found")
        if payload.active is not None:
            conn.execute(
                "UPDATE agents SET active = ? WHERE id = ?",
                (1 if payload.active else 0, agent_id),
            )
        if payload.password is not None:
            pw_hash, salt = hash_password(payload.password)
            conn.execute(
                "UPDATE agents SET password_hash = ?, salt = ? WHERE id = ?",
                (pw_hash, salt, agent_id),
            )
        row = conn.execute("SELECT * FROM agents WHERE id = ?", (agent_id,)).fetchone()
    return _row_to_agent(row)


@router.delete("/{agent_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_agent(agent_id: int, _super: dict = Depends(require_super_admin)):
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM agents WHERE id = ?", (agent_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Agent not found")
