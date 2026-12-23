import base64
import json
import os
import re
import secrets
from pathlib import Path
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from app.auth import require_super_admin
from app.db import UPLOAD_DIR, get_connection
from app.schemas import DestinationOut, ImageUploadIn, ImageUploadOut, PackageCreate, PackageOut, PackageUpdate

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

router = APIRouter(tags=["packages"])


def _row_to_package(row) -> PackageOut:
    return PackageOut(
        id=row["id"],
        slug=row["slug"],
        title=row["title"],
        place=row["place"],
        region=row["region"],
        category=row["category"],
        duration=row["duration"],
        days=row["days"],
        price=row["price"],
        rating=row["rating"],
        reviews=row["reviews"],
        group=row["group_size"],
        image=row["image"],
        galleryImage=row["gallery_image"] if "gallery_image" in row.keys() else None,
        accent=row["accent"],
        featured=bool(row["featured"]),
        tag=row["tag"],
        dates=json.loads(row["dates_json"]),
        description=row["description"],
        highlights=json.loads(row["highlights_json"]),
        itinerary=json.loads(row["itinerary_json"]),
    )


@router.get("/packages", response_model=list[PackageOut])
def list_packages(
    q: Optional[str] = Query(default=None),
    region: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    sort: Optional[str] = Query(default=None),
    featured: Optional[bool] = Query(default=None),
):
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM packages").fetchall()

    items = [_row_to_package(r) for r in rows]

    if featured is not None:
        items = [p for p in items if p.featured is featured]

    if q:
        needle = q.strip().lower()
        items = [
            p
            for p in items
            if needle in f"{p.title} {p.place} {p.region} {p.description}".lower()
        ]

    if region and region != "All places":
        items = [p for p in items if p.region == region]

    if category and category != "Any trip":
        items = [p for p in items if p.category == category]

    if sort == "Price: low to high":
        items.sort(key=lambda p: p.price)
    elif sort == "Price: high to low":
        items.sort(key=lambda p: p.price, reverse=True)
    elif sort == "Top rated":
        items.sort(key=lambda p: float(p.rating), reverse=True)

    return items


@router.get("/packages/{slug}", response_model=PackageOut)
def get_package(slug: str):
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM packages WHERE slug = ? OR id = ?", (slug, slug)
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Package not found")
    return _row_to_package(row)


@router.get("/destinations", response_model=list[DestinationOut])
def list_destinations():
    with get_connection() as conn:
        rows = conn.execute("SELECT name, count, image, filter FROM destinations ORDER BY id").fetchall()
    return [DestinationOut(**dict(r)) for r in rows]


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug or f"tour-{secrets.token_hex(3)}"


@router.post("/packages", response_model=PackageOut, status_code=status.HTTP_201_CREATED)
def create_package(payload: PackageCreate, _admin: str = Depends(require_super_admin)):
    base_slug = _slugify(payload.title)
    with get_connection() as conn:
        existing = conn.execute(
            "SELECT id FROM packages WHERE slug = ? OR id = ?", (base_slug, base_slug)
        ).fetchone()
        slug = f"{base_slug}-{secrets.token_hex(2)}" if existing else base_slug
        pkg_id = slug
        highlights = payload.highlights or [
            f"Guided sightseeing around {payload.place}",
            "Handpicked local stays & breakfast included",
        ]
        itinerary = payload.itinerary or [
            ["Day 1", f"Arrival in {payload.place}", "Meet your local tour leader and settle in."],
            [f"Day {payload.days}", "Departure", "Final breakfast and onward journey."],
        ]
        conn.execute(
            """
            INSERT INTO packages (
                id, slug, title, place, region, category, duration, days, price,
                rating, reviews, group_size, image, gallery_image, accent, featured, tag,
                dates_json, description, highlights_json, itinerary_json
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                pkg_id,
                slug,
                payload.title.strip(),
                payload.place.strip(),
                payload.region.strip(),
                payload.category,
                payload.duration.strip(),
                payload.days,
                payload.price,
                "5.0",
                0,
                payload.group.strip(),
                payload.image.strip(),
                payload.galleryImage.strip() if payload.galleryImage else None,
                payload.accent,
                1 if payload.featured else 0,
                payload.tag.strip() if payload.tag else None,
                json.dumps(payload.dates),
                payload.description.strip(),
                json.dumps(highlights),
                json.dumps(itinerary),
            ),
        )
        row = conn.execute("SELECT * FROM packages WHERE id = ?", (pkg_id,)).fetchone()
    return _row_to_package(row)


@router.post("/packages/upload", response_model=ImageUploadOut, status_code=status.HTTP_201_CREATED)
def upload_package_image(
    payload: ImageUploadIn,
    request: Request,
    _admin: str = Depends(require_super_admin),
):
    raw = payload.data
    if "," in raw and raw.startswith("data:"):
        raw = raw.split(",", 1)[1]
    try:
        decoded = base64.b64decode(raw, validate=True)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid base64 image data")
    if len(decoded) > 8 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image must be under 8 MB")

    ext = os.path.splitext(payload.filename)[1].lower()
    if ext not in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
        ext = ".jpg"
    fname = f"{secrets.token_hex(8)}{ext}"
    (UPLOAD_DIR / fname).write_bytes(decoded)
    base = str(request.base_url).rstrip("/")
    return ImageUploadOut(url=f"{base}/uploads/{fname}")


@router.patch("/packages/{package_id}", response_model=PackageOut)
def update_package(
    package_id: str,
    payload: PackageUpdate,
    _admin: str = Depends(require_super_admin),
):
    with get_connection() as conn:
        existing = conn.execute(
            "SELECT * FROM packages WHERE id = ? OR slug = ?", (package_id, package_id)
        ).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Package not found")

        updates = {}
        if payload.title is not None:
            updates["title"] = payload.title.strip()
        if payload.place is not None:
            updates["place"] = payload.place.strip()
        if payload.region is not None:
            updates["region"] = payload.region.strip()
        if payload.category is not None:
            updates["category"] = payload.category
        if payload.duration is not None:
            updates["duration"] = payload.duration.strip()
        if payload.days is not None:
            updates["days"] = payload.days
        if payload.price is not None:
            updates["price"] = payload.price
        if payload.group is not None:
            updates["group_size"] = payload.group.strip()
        if payload.image is not None:
            updates["image"] = payload.image.strip()
        if payload.galleryImage is not None:
            updates["gallery_image"] = payload.galleryImage.strip() or None
        if payload.featured is not None:
            updates["featured"] = 1 if payload.featured else 0
        if payload.tag is not None:
            updates["tag"] = payload.tag.strip() or None
        if payload.dates is not None:
            updates["dates_json"] = json.dumps(payload.dates)
        if payload.description is not None:
            updates["description"] = payload.description.strip()
        if payload.highlights is not None:
            updates["highlights_json"] = json.dumps(payload.highlights)

        if updates:
            set_clause = ", ".join(f"{k} = ?" for k in updates)
            conn.execute(
                f"UPDATE packages SET {set_clause} WHERE id = ?",
                (*updates.values(), existing["id"]),
            )
        row = conn.execute("SELECT * FROM packages WHERE id = ?", (existing["id"],)).fetchone()
    return _row_to_package(row)


@router.delete("/packages/{package_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_package(package_id: str, _admin: str = Depends(require_super_admin)):
    with get_connection() as conn:
        cur = conn.execute("DELETE FROM packages WHERE id = ? OR slug = ?", (package_id, package_id))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Package not found")

