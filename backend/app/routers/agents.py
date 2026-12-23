from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from app.auth import ADMIN_USERNAME, hash_password, require_super_admin
from app.db import get_connection
from app.schemas import AgentCreate, AgentOut, AgentUpdate

router = APIRouter(prefix="/agents", tags=["agents"])


def _row_to_agent(row) -> AgentOut:
    return AgentOut(
        id=row["id"],
        name=row["name"],
        email=row["email"],
        active=bool(row["active"]),
        createdAt=row["created_at"],
    )


@router.get("", response_model=list[AgentOut])
def list_agents(_super: dict = Depends(require_super_admin)):
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM agents ORDER BY id DESC").fetchall()
    return [_row_to_agent(r) for r in rows]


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
            INSERT INTO agents (name, email, password_hash, salt, active, created_at)
            VALUES (?, ?, ?, ?, 1, ?)
            """,
            (payload.name.strip(), email_norm, pw_hash, salt, created_at),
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
        row = conn.execute("SELECT * FROM agents WHERE id = ?", (agent_id,)).fetchone()
    return _row_to_agent(row)


@router.delete("/{agent_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_agent(agent_id: int, _super: dict = Depends(require_super_admin)):
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM agents WHERE id = ?", (agent_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Agent not found")
