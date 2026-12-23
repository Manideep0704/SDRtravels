from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from app.auth import require_super_admin
from app.db import get_connection
from app.schemas import OfferCreate, OfferOut, OfferUpdate

router = APIRouter(prefix="/offers", tags=["offers"])


def _row_to_offer(row) -> OfferOut:
    return OfferOut(
        id=row["id"],
        title=row["title"],
        badge=row["badge"],
        code=row["code"],
        description=row["description"],
        targetPath=row["target_path"],
        active=bool(row["active"]),
        createdAt=row["created_at"],
    )


@router.get("", response_model=list[OfferOut])
def list_offers(active: Optional[bool] = Query(default=None)):
    with get_connection() as conn:
        if active is None:
            rows = conn.execute("SELECT * FROM offers ORDER BY id DESC").fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM offers WHERE active = ? ORDER BY id DESC",
                (1 if active else 0,),
            ).fetchall()
    return [_row_to_offer(r) for r in rows]


@router.post("", response_model=OfferOut, status_code=status.HTTP_201_CREATED)
def create_offer(payload: OfferCreate, _admin: str = Depends(require_super_admin)):
    created_at = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        cur = conn.execute(
            """
            INSERT INTO offers (title, badge, code, description, target_path, active, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.title.strip(),
                payload.badge.strip().upper(),
                payload.code.strip().upper(),
                payload.description.strip(),
                payload.targetPath,
                1 if payload.active else 0,
                created_at,
            ),
        )
        row = conn.execute("SELECT * FROM offers WHERE id = ?", (cur.lastrowid,)).fetchone()
    return _row_to_offer(row)


@router.patch("/{offer_id}", response_model=OfferOut)
def update_offer(
    offer_id: int,
    payload: OfferUpdate,
    _admin: str = Depends(require_super_admin),
):
    with get_connection() as conn:
        existing = conn.execute("SELECT * FROM offers WHERE id = ?", (offer_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Offer not found")

        updates = {}
        if payload.title is not None:
            updates["title"] = payload.title.strip()
        if payload.badge is not None:
            updates["badge"] = payload.badge.strip().upper()
        if payload.code is not None:
            updates["code"] = payload.code.strip().upper()
        if payload.description is not None:
            updates["description"] = payload.description.strip()
        if payload.targetPath is not None:
            updates["target_path"] = payload.targetPath
        if payload.active is not None:
            updates["active"] = 1 if payload.active else 0

        if updates:
            set_clause = ", ".join(f"{k} = ?" for k in updates)
            conn.execute(
                f"UPDATE offers SET {set_clause} WHERE id = ?",
                (*updates.values(), offer_id),
            )
        row = conn.execute("SELECT * FROM offers WHERE id = ?", (offer_id,)).fetchone()
    return _row_to_offer(row)


@router.delete("/{offer_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_offer(offer_id: int, _admin: str = Depends(require_super_admin)):
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM offers WHERE id = ?", (offer_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Offer not found")
