import re
import secrets
import string
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from app.auth import require_admin
from app.db import get_connection
from app.schemas import TransferCreate, TransferOut, TransferStatusUpdate

router = APIRouter(prefix="/transfers", tags=["transfers"])


def _normalize_mobile(value: str) -> str:
    return re.sub(r"\D", "", value)


def _generate_ref() -> str:
    date_part = datetime.now(timezone.utc).strftime("%y%m%d")
    alphabet = string.ascii_uppercase + string.digits
    rand_part = "".join(secrets.choice(alphabet) for _ in range(6))
    return f"TR-{date_part}-{rand_part}"


def _row_to_transfer(row) -> TransferOut:
    return TransferOut(
        ref=row["ref"],
        name=row["name"],
        mobile=row["mobile"],
        email=row["email"],
        fromPlace=row["from_place"],
        toPlace=row["to_place"],
        tripType=row["trip_type"] if "trip_type" in row.keys() and row["trip_type"] else "One Way",
        travelDate=row["travel_date"],
        returnDate=row["return_date"] if "return_date" in row.keys() else None,
        passengers=row["passengers"],
        vehicleType=row["vehicle_type"],
        notes=row["notes"],
        status=row["status"],
        createdAt=row["created_at"],
    )


@router.post("", response_model=TransferOut, status_code=status.HTTP_201_CREATED)
def create_transfer(payload: TransferCreate):
    mobile_digits = _normalize_mobile(payload.mobile)
    if len(mobile_digits) < 10:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Enter a valid 10-digit mobile number.",
        )

    ref = _generate_ref()
    created_at = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO transfers (
                ref, name, mobile, email, from_place, to_place, trip_type,
                travel_date, return_date, passengers, vehicle_type, notes, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                ref,
                payload.name.strip(),
                mobile_digits,
                str(payload.email),
                payload.fromPlace.strip(),
                payload.toPlace.strip(),
                payload.tripType,
                payload.travelDate,
                payload.returnDate if payload.tripType == "Two Way" else None,
                payload.passengers,
                payload.vehicleType.strip(),
                payload.notes.strip(),
                "NEW",
                created_at,
            ),
        )
        row = conn.execute("SELECT * FROM transfers WHERE ref = ?", (ref,)).fetchone()
    return _row_to_transfer(row)


@router.get("", response_model=list[TransferOut])
def list_transfers(
    transfer_status: Optional[str] = Query(default=None, alias="status"),
    _admin: str = Depends(require_admin),
):
    with get_connection() as conn:
        if transfer_status and transfer_status != "ALL":
            rows = conn.execute(
                "SELECT * FROM transfers WHERE status = ? ORDER BY created_at DESC",
                (transfer_status,),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM transfers ORDER BY created_at DESC"
            ).fetchall()
    return [_row_to_transfer(r) for r in rows]


@router.patch("/{ref}/status", response_model=TransferOut)
def update_transfer_status(
    ref: str,
    payload: TransferStatusUpdate,
    _admin: str = Depends(require_admin),
):
    with get_connection() as conn:
        existing = conn.execute(
            "SELECT * FROM transfers WHERE UPPER(ref) = ?", (ref.strip().upper(),)
        ).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Transfer request not found")
        conn.execute(
            "UPDATE transfers SET status = ? WHERE ref = ?",
            (payload.status, existing["ref"]),
        )
        updated = conn.execute(
            "SELECT * FROM transfers WHERE ref = ?", (existing["ref"],)
        ).fetchone()
    return _row_to_transfer(updated)
