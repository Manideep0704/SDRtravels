import re
import secrets
import string
from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from app.auth import require_admin
from app.db import get_connection
from app.email_service import (
    send_admin_new_tour_booking,
    send_tour_booking_received,
    send_tour_booking_status,
)
from app.schemas import BookingCreate, BookingOut, BookingStatusUpdate

router = APIRouter(prefix="/bookings", tags=["bookings"])


def _normalize_mobile(value: str) -> str:
    return re.sub(r"\D", "", value)


def _generate_ref() -> str:
    date_part = datetime.now(timezone.utc).strftime("%y%m%d")
    alphabet = string.ascii_uppercase + string.digits
    rand_part = "".join(secrets.choice(alphabet) for _ in range(6))
    return f"RB-{date_part}-{rand_part}"


def _row_to_booking(row) -> BookingOut:
    return BookingOut(
        ref=row["ref"],
        name=row["name"],
        mobile=row["mobile"],
        email=row["email"],
        notes=row["notes"],
        packageId=row["package_id"],
        packageTitle=row["package_title"],
        date=row["departure_date"],
        adults=row["adults"],
        children=row["children"],
        status=row["status"],
        createdAt=row["created_at"],
    )


@router.post("", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def create_booking(payload: BookingCreate, background_tasks: BackgroundTasks):
    mobile_digits = _normalize_mobile(payload.mobile)
    if len(mobile_digits) < 10:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Enter a valid 10-digit mobile number.",
        )

    with get_connection() as conn:
        pkg = conn.execute(
            "SELECT id, title FROM packages WHERE id = ?", (payload.packageId,)
        ).fetchone()
        if not pkg:
            raise HTTPException(status_code=404, detail="Selected package not found.")

        ref = _generate_ref()
        created_at = datetime.now(timezone.utc).isoformat()
        conn.execute(
            """
            INSERT INTO bookings (
                ref, name, mobile, email, notes, package_id, package_title,
                departure_date, adults, children, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                ref,
                payload.name.strip(),
                mobile_digits,
                str(payload.email),
                payload.notes.strip(),
                pkg["id"],
                pkg["title"],
                payload.date,
                payload.adults,
                payload.children,
                "PENDING",
                created_at,
            ),
        )
        row = conn.execute("SELECT * FROM bookings WHERE ref = ?", (ref,)).fetchone()
    out = _row_to_booking(row)
    background_tasks.add_task(send_tour_booking_received, out)
    background_tasks.add_task(send_admin_new_tour_booking, out)
    return out


@router.get("", response_model=list[BookingOut])
def list_bookings(
    booking_status: Optional[str] = Query(default=None, alias="status"),
    _admin: str = Depends(require_admin),
):
    with get_connection() as conn:
        if booking_status and booking_status != "ALL":
            rows = conn.execute(
                "SELECT * FROM bookings WHERE status = ? ORDER BY created_at DESC",
                (booking_status,),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM bookings ORDER BY created_at DESC"
            ).fetchall()
    return [_row_to_booking(r) for r in rows]


@router.get("/track", response_model=BookingOut)
def track_booking(ref: Optional[str] = Query(default=None), mobile: str = Query(...)):
    normalized_ref = (ref or "").strip().upper()
    mobile_digits = _normalize_mobile(mobile)
    if len(mobile_digits) < 10:
        raise HTTPException(
            status_code=422,
            detail="Enter a valid 10-digit mobile number.",
        )

    with get_connection() as conn:
        if normalized_ref:
            row = conn.execute(
                "SELECT * FROM bookings WHERE UPPER(ref) = ?", (normalized_ref,)
            ).fetchone()
            if row and _normalize_mobile(row["mobile"]) == mobile_digits:
                return _row_to_booking(row)

            t = conn.execute(
                "SELECT * FROM transfers WHERE UPPER(ref) = ?", (normalized_ref,)
            ).fetchone()
            if t and _normalize_mobile(t["mobile"]) == mobile_digits:
                tk = t.keys()
                return BookingOut(
                    ref=t["ref"],
                    name=t["name"],
                    mobile=t["mobile"],
                    email=t["email"],
                    notes=t["notes"],
                    packageId="transfer",
                    packageTitle=f"{t['from_place']} → {t['to_place']} ({t['vehicle_type']})",
                    date=t["travel_date"],
                    adults=t["passengers"],
                    children=0,
                    status=t["status"],
                    pickupOtp=(t["pickup_otp"] if "pickup_otp" in tk and t["status"] in ("CONFIRMED", "ON_TRIP") else None),
                    assignedAgentName=t["assigned_agent_name"] if "assigned_agent_name" in tk else None,
                    assignedVehicleName=t["assigned_vehicle_name"] if "assigned_vehicle_name" in tk else None,
                    assignedVehicleNumber=t["assigned_vehicle_number"] if "assigned_vehicle_number" in tk else None,
                    createdAt=t["created_at"],
                )
        else:
            bookings = conn.execute(
                "SELECT * FROM bookings ORDER BY created_at DESC"
            ).fetchall()
            transfers = conn.execute(
                "SELECT * FROM transfers ORDER BY created_at DESC"
            ).fetchall()
            matches = []
            for row in bookings:
                if _normalize_mobile(row["mobile"]) == mobile_digits:
                    matches.append(_row_to_booking(row))
            for t in transfers:
                if _normalize_mobile(t["mobile"]) == mobile_digits:
                    tk = t.keys()
                    matches.append(
                        BookingOut(
                            ref=t["ref"],
                            name=t["name"],
                            mobile=t["mobile"],
                            email=t["email"],
                            notes=t["notes"],
                            packageId="transfer",
                            packageTitle=f"{t['from_place']} → {t['to_place']} ({t['vehicle_type']})",
                            date=t["travel_date"],
                            adults=t["passengers"],
                            children=0,
                            status=t["status"],
                            pickupOtp=(t["pickup_otp"] if "pickup_otp" in tk and t["status"] in ("CONFIRMED", "ON_TRIP") else None),
                            assignedAgentName=t["assigned_agent_name"] if "assigned_agent_name" in tk else None,
                            assignedVehicleName=t["assigned_vehicle_name"] if "assigned_vehicle_name" in tk else None,
                            assignedVehicleNumber=t["assigned_vehicle_number"] if "assigned_vehicle_number" in tk else None,
                            createdAt=t["created_at"],
                        )
                    )
            if matches:
                matches.sort(key=lambda m: m.createdAt, reverse=True)
                return matches[0]

    raise HTTPException(
        status_code=404,
        detail="We couldn’t find a request with those details. Double-check and try again.",
    )


@router.get("/{ref}", response_model=BookingOut)
def get_booking(ref: str):
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM bookings WHERE UPPER(ref) = ?", (ref.strip().upper(),)
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Booking not found")
    out = _row_to_booking(row)
    out.mobile = f"******{out.mobile[-4:]}" if len(out.mobile) >= 4 else "******"
    out.email = "***"
    out.notes = ""
    return out


@router.patch("/{ref}/status", response_model=BookingOut)
def update_booking_status(
    ref: str,
    payload: BookingStatusUpdate,
    background_tasks: BackgroundTasks,
    _admin: str = Depends(require_admin),
):
    with get_connection() as conn:
        existing = conn.execute(
            "SELECT * FROM bookings WHERE UPPER(ref) = ?", (ref.strip().upper(),)
        ).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Booking not found")
        conn.execute(
            "UPDATE bookings SET status = ? WHERE ref = ?",
            (payload.status, existing["ref"]),
        )
        updated = conn.execute(
            "SELECT * FROM bookings WHERE ref = ?", (existing["ref"],)
        ).fetchone()
    out = _row_to_booking(updated)
    background_tasks.add_task(send_tour_booking_status, out)
    return out
