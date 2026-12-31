from datetime import datetime, timezone
from fastapi import APIRouter, BackgroundTasks, status
from app.db import get_connection
from app.email_service import (
    send_admin_contact_inquiry,
    send_contact_acknowledgement,
    send_newsletter_welcome,
)
from app.schemas import ContactCreate, MessageResponse, NewsletterCreate

router = APIRouter(tags=["inquiries"])


@router.post("/contact", response_model=MessageResponse, status_code=status.HTTP_201_CREATED)
def submit_contact(payload: ContactCreate, background_tasks: BackgroundTasks):
    name = payload.name.strip()
    email = str(payload.email)
    message = payload.message.strip()
    with get_connection() as conn:
        conn.execute(
            "INSERT INTO contact_messages (name, email, message, created_at) VALUES (?, ?, ?, ?)",
            (
                name,
                email,
                message,
                datetime.now(timezone.utc).isoformat(),
            ),
        )
    background_tasks.add_task(send_contact_acknowledgement, name, email, message)
    background_tasks.add_task(send_admin_contact_inquiry, name, email, message)
    return MessageResponse(message="Message received. A real person will get back to you soon.")


@router.post("/newsletter", response_model=MessageResponse, status_code=status.HTTP_201_CREATED)
def subscribe_newsletter(payload: NewsletterCreate, background_tasks: BackgroundTasks):
    email = str(payload.email).lower()
    with get_connection() as conn:
        conn.execute(
            "INSERT OR IGNORE INTO newsletter_subscribers (email, created_at) VALUES (?, ?)",
            (email, datetime.now(timezone.utc).isoformat()),
        )
    background_tasks.add_task(send_newsletter_welcome, email)
    return MessageResponse(message="You’re on the list. Keep an eye on your inbox!")
