from datetime import datetime, timezone
from fastapi import APIRouter, status
from app.db import get_connection
from app.schemas import ContactCreate, MessageResponse, NewsletterCreate

router = APIRouter(tags=["inquiries"])


@router.post("/contact", response_model=MessageResponse, status_code=status.HTTP_201_CREATED)
def submit_contact(payload: ContactCreate):
    with get_connection() as conn:
        conn.execute(
            "INSERT INTO contact_messages (name, email, message, created_at) VALUES (?, ?, ?, ?)",
            (
                payload.name.strip(),
                str(payload.email),
                payload.message.strip(),
                datetime.now(timezone.utc).isoformat(),
            ),
        )
    return MessageResponse(message="Message received. A real person will get back to you soon.")


@router.post("/newsletter", response_model=MessageResponse, status_code=status.HTTP_201_CREATED)
def subscribe_newsletter(payload: NewsletterCreate):
    with get_connection() as conn:
        conn.execute(
            "INSERT OR IGNORE INTO newsletter_subscribers (email, created_at) VALUES (?, ?)",
            (str(payload.email).lower(), datetime.now(timezone.utc).isoformat()),
        )
    return MessageResponse(message="You’re on the list. Keep an eye on your inbox!")
