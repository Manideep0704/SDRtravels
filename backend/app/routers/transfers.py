import re
import secrets
import string
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from app.auth import require_admin, require_super_admin
from app.db import get_connection
from app.email_service import (
    send_admin_cab_accepted,
    send_admin_new_cab_booking,
    send_cab_booking_received,
    send_cab_driver_assigned,
    send_cab_status_updated,
    send_new_cab_alert_to_agents,
)
from app.schemas import (
    TransferAssignUpdate,
    TransferCreate,
    TransferOtpVerify,
    TransferOut,
    TransferPublicOut,
    TransferRatingIn,
    TransferStatusUpdate,
)

router = APIRouter(prefix="/transfers", tags=["transfers"])


def _normalize_mobile(value: str) -> str:
    return re.sub(r"\D", "", value)


def _generate_ref() -> str:
    date_part = datetime.now(timezone.utc).strftime("%y%m%d")
    alphabet = string.ascii_uppercase + string.digits
    rand_part = "".join(secrets.choice(alphabet) for _ in range(6))
    return f"TR-{date_part}-{rand_part}"


def _generate_otp() -> str:
    return f"{secrets.randbelow(9000) + 1000}"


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
        pickupOtp=row["pickup_otp"] if "pickup_otp" in keys else None,
        rating=row["rating"] if "rating" in keys else None,
        feedback=row["feedback"] if "feedback" in keys else None,
        ratedAt=row["rated_at"] if "rated_at" in keys else None,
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
        agent_rows = conn.execute("SELECT email FROM agents WHERE active = 1").fetchall()
    out = _row_to_transfer(row)
    agent_emails = [r["email"] for r in agent_rows if r["email"]]
    background_tasks.add_task(send_cab_booking_received, out)
    background_tasks.add_task(send_admin_new_cab_booking, out)
    if agent_emails:
        background_tasks.add_task(send_new_cab_alert_to_agents, out, agent_emails)
    return out


@router.get("", response_model=list[TransferOut])
def list_transfers(
    transfer_status: Optional[str] = Query(default=None, alias="status"),
    admin: dict = Depends(require_admin),
):
    clauses = []
    params: list = []

    is_agent = admin.get("role") == "agent"
    agent_id = admin.get("id")

    if is_agent:
        clauses.append("status != ?")
        params.append("CANCELLED")

    if transfer_status and transfer_status != "ALL":
        clauses.append("status = ?")
        params.append(transfer_status)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    with get_connection() as conn:
        rows = conn.execute(
            f"SELECT * FROM transfers {where_sql} ORDER BY created_at DESC",
            tuple(params),
        ).fetchall()

    results = []
    for r in rows:
        item = _row_to_transfer(r)
        if is_agent:
            # Never expose the customer's pickup OTP to driver accounts
            item.pickupOtp = None
            if item.assignedAgentId is not None and item.assignedAgentId != agent_id:
                item.mobile = "Hidden"
                item.email = "hidden@sdrtravels.shop"
                item.notes = " | ".join(
                    p for p in item.notes.split("|") if "Pickup GPS:" not in p
                ).strip()
        results.append(item)
    return results


@router.post("/{ref}/accept", response_model=TransferOut)
def accept_transfer(
    ref: str,
    background_tasks: BackgroundTasks,
    admin: dict = Depends(require_admin),
):
    if admin.get("role") != "agent":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only driver/agent accounts can accept rides.",
        )
    agent_id = admin.get("id")
    with get_connection() as conn:
        agent = conn.execute(
            "SELECT id, name, vehicle_name, vehicle_number, active FROM agents WHERE id = ?",
            (agent_id,),
        ).fetchone()
        if not agent or not agent["active"]:
            raise HTTPException(status_code=403, detail="Agent account is disabled.")

        existing = conn.execute(
            "SELECT * FROM transfers WHERE UPPER(ref) = ?", (ref.strip().upper(),)
        ).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Ride not found.")

        # Atomic first-come-first-served claim + generate 4-digit pickup OTP
        otp = existing["pickup_otp"] if "pickup_otp" in existing.keys() and existing["pickup_otp"] else _generate_otp()
        cur = conn.execute(
            """
            UPDATE transfers
            SET assigned_agent_id = ?,
                assigned_agent_name = ?,
                assigned_vehicle_name = ?,
                assigned_vehicle_number = ?,
                pickup_otp = ?,
                status = 'CONFIRMED'
            WHERE ref = ?
              AND assigned_agent_id IS NULL
              AND status IN ('NEW', 'CONTACTED')
            """,
            (
                agent["id"],
                agent["name"],
                agent["vehicle_name"] if "vehicle_name" in agent.keys() else None,
                agent["vehicle_number"] if "vehicle_number" in agent.keys() else None,
                otp,
                existing["ref"],
            ),
        )
        if cur.rowcount == 0:
            latest = conn.execute(
                "SELECT assigned_agent_id, status FROM transfers WHERE ref = ?",
                (existing["ref"],),
            ).fetchone()
            if latest and latest["assigned_agent_id"] is not None:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="This ride has already been accepted by another agent.",
                )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="This ride is no longer available to accept.",
            )

        updated = conn.execute(
            "SELECT * FROM transfers WHERE ref = ?", (existing["ref"],)
        ).fetchone()
    out = _row_to_transfer(updated)
    background_tasks.add_task(send_cab_driver_assigned, out)
    background_tasks.add_task(send_admin_cab_accepted, out)
    # Hide OTP from the accepting driver's API response
    out.pickupOtp = None
    return out


@router.get("/{ref}/public", response_model=TransferPublicOut)
def get_transfer_public(ref: str):
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM transfers WHERE UPPER(ref) = ?", (ref.strip().upper(),)
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Ride not found.")
    keys = row.keys()
    return TransferPublicOut(
        ref=row["ref"],
        fromPlace=row["from_place"],
        toPlace=row["to_place"],
        vehicleType=row["vehicle_type"],
        assignedAgentName=row["assigned_agent_name"] if "assigned_agent_name" in keys else None,
        status=row["status"],
        rating=row["rating"] if "rating" in keys else None,
        feedback=row["feedback"] if "feedback" in keys else None,
    )


@router.post("/{ref}/rate", response_model=TransferPublicOut)
def rate_transfer(ref: str, payload: TransferRatingIn):
    rated_at = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        existing = conn.execute(
            "SELECT * FROM transfers WHERE UPPER(ref) = ?", (ref.strip().upper(),)
        ).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Ride not found.")
        if existing["status"] != "COMPLETED":
            raise HTTPException(status_code=400, detail="Only completed rides can be rated.")
        keys = existing.keys()
        if "rating" in keys and existing["rating"] is not None:
            raise HTTPException(status_code=409, detail="This ride has already been rated.")
        conn.execute(
            "UPDATE transfers SET rating = ?, feedback = ?, rated_at = ? WHERE ref = ?",
            (payload.rating, payload.feedback.strip(), rated_at, existing["ref"]),
        )
        updated = conn.execute(
            "SELECT * FROM transfers WHERE ref = ?", (existing["ref"],)
        ).fetchone()
    u_keys = updated.keys()
    return TransferPublicOut(
        ref=updated["ref"],
        fromPlace=updated["from_place"],
        toPlace=updated["to_place"],
        vehicleType=updated["vehicle_type"],
        assignedAgentName=updated["assigned_agent_name"] if "assigned_agent_name" in u_keys else None,
        status=updated["status"],
        rating=updated["rating"] if "rating" in u_keys else None,
        feedback=updated["feedback"] if "feedback" in u_keys else None,
    )


@router.post("/{ref}/start", response_model=TransferOut)
def start_transfer_with_otp(
    ref: str,
    payload: TransferOtpVerify,
    background_tasks: BackgroundTasks,
    admin: dict = Depends(require_admin),
):
    with get_connection() as conn:
        existing = conn.execute(
            "SELECT * FROM transfers WHERE UPPER(ref) = ?", (ref.strip().upper(),)
        ).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Ride not found.")

        if admin.get("role") == "agent":
            assigned_id = existing["assigned_agent_id"] if "assigned_agent_id" in existing.keys() else None
            if assigned_id != admin.get("id"):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You can only start rides assigned to you.",
                )

        if existing["status"] != "CONFIRMED":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only confirmed rides can be started with OTP.",
            )

        expected_otp = (existing["pickup_otp"] if "pickup_otp" in existing.keys() else "") or ""
        if not expected_otp or payload.otp.strip() != expected_otp:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid OTP. Ask the customer for the 4-digit pickup OTP.",
            )

        conn.execute(
            "UPDATE transfers SET status = 'ON_TRIP' WHERE ref = ?",
            (existing["ref"],),
        )
        updated = conn.execute(
            "SELECT * FROM transfers WHERE ref = ?", (existing["ref"],)
        ).fetchone()

    out = _row_to_transfer(updated)
    background_tasks.add_task(send_cab_status_updated, out)
    if admin.get("role") == "agent":
        out.pickupOtp = None
    return out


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
            otp = existing["pickup_otp"] if "pickup_otp" in existing.keys() and existing["pickup_otp"] else _generate_otp()
            conn.execute(
                """
                UPDATE transfers
                SET assigned_agent_id = ?,
                    assigned_agent_name = ?,
                    assigned_vehicle_name = ?,
                    assigned_vehicle_number = ?,
                    pickup_otp = ?,
                    status = ?
                WHERE ref = ?
                """,
                (
                    agent["id"],
                    agent["name"],
                    agent["vehicle_name"] if "vehicle_name" in agent.keys() else None,
                    agent["vehicle_number"] if "vehicle_number" in agent.keys() else None,
                    otp,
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
