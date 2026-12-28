import re
import secrets
import string
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from app.auth import require_admin, require_super_admin
from app.db import get_connection
from app.email_service import (
    send_cab_booking_received,
    send_cab_driver_assigned,
    send_cab_status_updated,
)
from app.schemas import TransferAssignUpdate, TransferCreate, TransferOut, TransferStatusUpdate

router = APIRouter(prefix="/transfers", tags=["transfers"])


def _normalize_mobile(value: str) -> str:
    return re.sub(r"\D", "", value)


def _generate_ref() -> str:
    date_part = datetime.now(timezone.utc).strftime("%y%m%d")
    alphabet = string.ascii_uppercase + string.digits
    rand_part = "".join(secrets.choice(alphabet) for _ in range(6))
    return f"TR-{date_part}-{rand_part}"


def _row_to_transfer(row) -> TransferOut:
    keys = row.keys()
    return TransferOut(
        ref=row["ref"],
        name=row["name"],
        mobile=row["mobile"],
        email=row["email"],
        fromPlace=row["from_place"],
        toPlace=row["to_place"],
        tripType=row["trip_type"] if "trip_type" in keys and row["trip_type"] else "One Way",
        travelDate=row["travel_date"],
        returnDate=row["return_date"] if "return_date" in keys else None,
        passengers=row["passengers"],
        vehicleType=row["vehicle_type"],
        notes=row["notes"],
        status=row["status"],
        assignedAgentId=row["assigned_agent_id"] if "assigned_agent_id" in keys else None,
        assignedAgentName=row["assigned_agent_name"] if "assigned_agent_name" in keys else None,
        assignedVehicleName=row["assigned_vehicle_name"] if "assigned_vehicle_name" in keys else None,
        assignedVehicleNumber=row["assigned_vehicle_number"] if "assigned_vehicle_number" in keys else None,
        createdAt=row["created_at"],
    )


@router.post("", response_model=TransferOut, status_code=status.HTTP_201_CREATED)
def create_transfer(payload: TransferCreate, background_tasks: BackgroundTasks):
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
    out = _row_to_transfer(row)
    background_tasks.add_task(send_cab_booking_received, out)
    return out


@router.get("", response_model=list[TransferOut])
def list_transfers(
    transfer_status: Optional[str] = Query(default=None, alias="status"),
    admin: dict = Depends(require_admin),
):
    clauses = []
    params: list = []

    if admin.get("role") == "agent":
        clauses.append("assigned_agent_id = ?")
        params.append(admin.get("id"))

    if transfer_status and transfer_status != "ALL":
        clauses.append("status = ?")
        params.append(transfer_status)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    with get_connection() as conn:
        rows = conn.execute(
            f"SELECT * FROM transfers {where_sql} ORDER BY created_at DESC",
            tuple(params),
        ).fetchall()
    return [_row_to_transfer(r) for r in rows]


@router.patch("/{ref}/assign", response_model=TransferOut)
def assign_transfer_driver(
    ref: str,
    payload: TransferAssignUpdate,
    background_tasks: BackgroundTasks,
    _super: dict = Depends(require_super_admin),
):
    with get_connection() as conn:
        existing = conn.execute(
            "SELECT * FROM transfers WHERE UPPER(ref) = ?", (ref.strip().upper(),)
        ).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Transfer request not found")

        if payload.agentId is None:
            conn.execute(
                """
                UPDATE transfers
                SET assigned_agent_id = NULL,
                    assigned_agent_name = NULL,
                    assigned_vehicle_name = NULL,
                    assigned_vehicle_number = NULL
                WHERE ref = ?
                """,
                (existing["ref"],),
            )
        else:
            agent = conn.execute(
                "SELECT id, name, vehicle_name, vehicle_number, active FROM agents WHERE id = ?",
                (payload.agentId,),
            ).fetchone()
            if not agent:
                raise HTTPException(status_code=404, detail="Driver/agent not found")
            if not agent["active"]:
                raise HTTPException(status_code=400, detail="Cannot assign a disabled driver/agent")
            next_status = existing["status"]
            if next_status in ("NEW", "CONTACTED"):
                next_status = "CONFIRMED"
            conn.execute(
                """
                UPDATE transfers
                SET assigned_agent_id = ?,
                    assigned_agent_name = ?,
                    assigned_vehicle_name = ?,
                    assigned_vehicle_number = ?,
                    status = ?
                WHERE ref = ?
                """,
                (
                    agent["id"],
                    agent["name"],
                    agent["vehicle_name"] if "vehicle_name" in agent.keys() else None,
                    agent["vehicle_number"] if "vehicle_number" in agent.keys() else None,
                    next_status,
                    existing["ref"],
                ),
            )

        updated = conn.execute(
            "SELECT * FROM transfers WHERE ref = ?", (existing["ref"],)
        ).fetchone()
    out = _row_to_transfer(updated)
    if out.assignedAgentId is not None:
        background_tasks.add_task(send_cab_driver_assigned, out)
    return out


@router.patch("/{ref}/status", response_model=TransferOut)
def update_transfer_status(
    ref: str,
    payload: TransferStatusUpdate,
    background_tasks: BackgroundTasks,
    admin: dict = Depends(require_admin),
):
    with get_connection() as conn:
        existing = conn.execute(
            "SELECT * FROM transfers WHERE UPPER(ref) = ?", (ref.strip().upper(),)
        ).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Transfer request not found")

        if admin.get("role") == "agent":
            assigned_id = existing["assigned_agent_id"] if "assigned_agent_id" in existing.keys() else None
            if assigned_id != admin.get("id"):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You can only update rides assigned to you.",
                )

        conn.execute(
            "UPDATE transfers SET status = ? WHERE ref = ?",
            (payload.status, existing["ref"]),
        )
        updated = conn.execute(
            "SELECT * FROM transfers WHERE ref = ?", (existing["ref"],)
        ).fetchone()
    out = _row_to_transfer(updated)
    background_tasks.add_task(send_cab_status_updated, out)
    return out
