import html
import json
import logging
import os
import smtplib
import urllib.request
from email.message import EmailMessage
from typing import Iterable, Optional

logger = logging.getLogger("sdr.email")

SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", "465"))
SMTP_USER = os.getenv("SMTP_USER", "sdrtravels.info@gmail.com")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
SMTP_FROM_NAME = os.getenv("SMTP_FROM_NAME", "SDR Tours and Travels")
RESEND_API_KEY = os.getenv("RESEND_API_KEY", "").strip()
RESEND_FROM = os.getenv("RESEND_FROM", f"{SMTP_FROM_NAME} <onboarding@resend.dev>")
HELPDESK_PHONE = "+91 87124 14494"
PUBLIC_SITE_URL = os.getenv("PUBLIC_SITE_URL", "https://sdrtravels.shop").rstrip("/")
ADMIN_ALERT_EMAIL = os.getenv("ADMIN_ALERT_EMAIL", "sdrtravels.official@gmail.com").strip()


def _render_html(
    heading: str,
    greeting: str,
    intro: str,
    rows: Iterable[tuple[str, str]] = (),
    note: str = "",
    cta_label: str = "Track Booking",
    cta_url: str = "",
) -> str:
    rows_html = "".join(
        f"""
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e6edf5;color:#64748b;font-size:13px;width:40%;">{html.escape(k)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e6edf5;color:#0f172a;font-size:13px;font-weight:600;">{html.escape(str(v))}</td>
        </tr>
        """
        for k, v in rows
        if v
    )
    table_block = (
        f'<table style="width:100%;border-collapse:collapse;margin:16px 0;background:#f8fafd;border:1px solid #dce6f4;border-radius:10px;overflow:hidden;">{rows_html}</table>'
        if rows_html
        else ""
    )
    note_block = (
        f'<p style="margin:14px 0 0;padding:12px 14px;border-radius:8px;background:#eef5ff;color:#0f2d5c;font-size:13px;line-height:1.5;">{html.escape(note)}</p>'
        if note
        else ""
    )
    cta_block = (
        f'<p style="margin:20px 0 0;"><a href="{html.escape(cta_url)}" style="display:inline-block;padding:10px 20px;border-radius:8px;background:#0f4ea3;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;">{html.escape(cta_label)}</a></p>'
        if cta_url
        else ""
    )
    return f"""
    <!doctype html>
    <html>
      <body style="margin:0;padding:24px;background:#f3f6fb;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
        <div style="max-width:580px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;">
          <div style="background:linear-gradient(120deg,#072452 0%,#0f4ea3 100%);padding:18px 24px;color:#ffffff;">
            <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#93c5fd;font-weight:700;">SDR Tours and Travels</div>
            <h1 style="margin:6px 0 0;font-size:20px;line-height:1.3;">{html.escape(heading)}</h1>
          </div>
          <div style="padding:22px 24px;">
            <p style="margin:0 0 10px;font-size:14px;font-weight:600;">{html.escape(greeting)}</p>
            <p style="margin:0;font-size:14px;line-height:1.55;color:#334155;">{html.escape(intro)}</p>
            {table_block}
            {note_block}
            {cta_block}
          </div>
          <div style="padding:14px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
            Need help? Call or WhatsApp us at <strong style="color:#0f172a;">{HELPDESK_PHONE}</strong> or reply to <a href="mailto:{SMTP_USER}" style="color:#0f4ea3;">{SMTP_USER}</a>.
          </div>
        </div>
      </body>
    </html>
    """


def send_email_with_status(
    to_email: str,
    subject: str,
    plain_body: str,
    html_body: str,
    reply_to: Optional[str] = None,
) -> tuple[bool, str]:
    if not to_email:
        return False, "Missing recipient email"

    smtp_user = os.getenv("SMTP_USER", SMTP_USER).strip()
    smtp_password = os.getenv("SMTP_PASSWORD", SMTP_PASSWORD).replace(" ", "").strip()
    smtp_host = os.getenv("SMTP_HOST", SMTP_HOST).strip()
    smtp_port = int(os.getenv("SMTP_PORT", str(SMTP_PORT)))
    from_name = os.getenv("SMTP_FROM_NAME", SMTP_FROM_NAME).strip()
    webhook_url = os.getenv("EMAIL_WEBHOOK_URL", "").strip()
    webhook_secret = os.getenv("EMAIL_WEBHOOK_SECRET", "").strip()
    resend_key = os.getenv("RESEND_API_KEY", RESEND_API_KEY).strip()

    # 1. Google Apps Script Web App (free HTTPS relay sending from sdrtravels.info@gmail.com)
    if webhook_url:
        try:
            payload = {
                "secret": webhook_secret,
                "to": to_email,
                "subject": subject,
                "body": plain_body,
                "htmlBody": html_body,
                "name": from_name,
                "replyTo": reply_to or smtp_user,
            }
            req = urllib.request.Request(
                webhook_url,
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json", "Accept": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=20) as resp:
                raw = resp.read().decode("utf-8", errors="ignore")
                logger.info("Webhook email response: to=%s status=%s body=%s", to_email, resp.status, raw[:300])
                try:
                    parsed = json.loads(raw)
                except Exception:
                    return False, f"Apps Script did not return JSON ({resp.status}): {raw[:200]}"
                if parsed.get("ok") is True:
                    return True, f"Sent via Google Apps Script ({resp.status})"
                return False, f"Apps Script error: {parsed.get('error', raw[:200])}"
        except Exception as exc:
            logger.exception("Webhook email failed: to=%s err=%s", to_email, exc)
            return False, f"Google Apps Script error: {exc}"

    # 2. Optional HTTPS provider: Resend
    if resend_key:
        try:
            payload = {
                "from": os.getenv("RESEND_FROM", RESEND_FROM),
                "to": [to_email],
                "reply_to": reply_to or smtp_user,
                "subject": subject,
                "html": html_body,
                "text": plain_body,
            }
            req = urllib.request.Request(
                "https://api.resend.com/emails",
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Authorization": f"Bearer {resend_key}",
                    "Content-Type": "application/json",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=15) as resp:
                logger.info("Resend email sent: to=%s status=%s", to_email, resp.status)
                return True, f"Sent via Resend ({resp.status})"
        except Exception as exc:
            logger.exception("Resend email failed: to=%s err=%s", to_email, exc)
            return False, f"Resend error: {exc}"

    # Direct Gmail SMTP (tries configured port, then falls back 465 <-> 587)
    if not smtp_password:
        logger.warning(
            "Email skipped (SMTP_PASSWORD not set): to=%s subject=%s", to_email, subject
        )
        return False, "SMTP_PASSWORD (or RESEND_API_KEY) not set"

    msg = EmailMessage()
    msg["From"] = f"{from_name} <{smtp_user}>"
    msg["To"] = to_email
    msg["Subject"] = subject
    msg["Reply-To"] = reply_to or smtp_user
    msg.set_content(plain_body)
    msg.add_alternative(html_body, subtype="html")

    ports_to_try = [smtp_port] + ([587] if smtp_port == 465 else [465])
    last_err = ""
    for port in ports_to_try:
        try:
            if port == 465:
                with smtplib.SMTP_SSL(smtp_host, port, timeout=12) as server:
                    server.login(smtp_user, smtp_password)
                    server.send_message(msg)
            else:
                with smtplib.SMTP(smtp_host, port, timeout=12) as server:
                    server.starttls()
                    server.login(smtp_user, smtp_password)
                    server.send_message(msg)
            logger.info("SMTP email sent: to=%s port=%s subject=%s", to_email, port, subject)
            return True, f"Sent via SMTP port {port}"
        except Exception as exc:
            last_err = f"SMTP port {port} error: {exc}"
            logger.warning("Email attempt failed: to=%s %s", to_email, last_err)

    logger.error("All email attempts failed: to=%s %s", to_email, last_err)
    return False, last_err


def send_email(
    to_email: str,
    subject: str,
    plain_body: str,
    html_body: str,
    reply_to: Optional[str] = None,
) -> bool:
    ok, _ = send_email_with_status(to_email, subject, plain_body, html_body, reply_to)
    return ok


def send_tour_booking_received(booking) -> None:
    track_url = f"{PUBLIC_SITE_URL}/track?ref={booking.ref}"
    rows = [
        ("Booking Reference", booking.ref),
        ("Tour Package", booking.packageTitle),
        ("Departure Date", booking.date),
        ("Travellers", f"{booking.adults} adult(s), {booking.children} child(ren)"),
        ("Status", booking.status),
    ]
    plain = (
        f"Hi {booking.name},\n\n"
        f"Thank you for booking with SDR Tours and Travels! Your tour request has been received.\n\n"
        + "\n".join(f"{k}: {v}" for k, v in rows)
        + f"\n\nTrack your booking: {track_url}\nHelpdesk: {HELPDESK_PHONE}\n"
    )
    body = _render_html(
        heading="Tour Booking Request Received",
        greeting=f"Hi {booking.name},",
        intro="Thank you for choosing SDR Tours and Travels. We have received your tour booking request and our team will contact you shortly to confirm availability.",
        rows=rows,
        note="No advance payment is required until your booking is confirmed.",
        cta_label="Track Your Booking",
        cta_url=track_url,
    )
    send_email(
        booking.email,
        f"Booking Request Received ({booking.ref}) — SDR Tours and Travels",
        plain,
        body,
    )


def send_tour_booking_status(booking) -> None:
    track_url = f"{PUBLIC_SITE_URL}/track?ref={booking.ref}"
    rows = [
        ("Booking Reference", booking.ref),
        ("Tour Package", booking.packageTitle),
        ("Departure Date", booking.date),
        ("Updated Status", booking.status),
    ]
    status_msg = {
        "CONFIRMED": "Great news! Your tour booking has been confirmed. Our travel desk will share your final itinerary and pickup details shortly.",
        "REJECTED": "We are unable to confirm this tour booking for the selected date. Please call us to explore alternative dates or packages.",
    }.get(booking.status, f"Your tour booking status has been updated to {booking.status}.")
    plain = (
        f"Hi {booking.name},\n\n{status_msg}\n\n"
        + "\n".join(f"{k}: {v}" for k, v in rows)
        + f"\n\nTrack your booking: {track_url}\nHelpdesk: {HELPDESK_PHONE}\n"
    )
    body = _render_html(
        heading=f"Tour Booking {booking.status.title()}",
        greeting=f"Hi {booking.name},",
        intro=status_msg,
        rows=rows,
        cta_label="View Booking Status",
        cta_url=track_url,
    )
    send_email(
        booking.email,
        f"Tour Booking {booking.status.title()} ({booking.ref}) — SDR Tours and Travels",
        plain,
        body,
    )


def send_cab_booking_received(transfer) -> None:
    track_url = f"{PUBLIC_SITE_URL}/track?ref={transfer.ref}"
    rows = [
        ("Booking Reference", transfer.ref),
        ("Pickup", transfer.fromPlace),
        ("Drop", transfer.toPlace),
        ("Trip Type", transfer.tripType),
        ("Pickup Date", transfer.travelDate),
        ("Return Date", transfer.returnDate or ""),
        ("Vehicle", f"{transfer.vehicleType} ({transfer.passengers} pax)"),
        ("Details / Estimate", transfer.notes or ""),
        ("Status", transfer.status),
    ]
    plain = (
        f"Hi {transfer.name},\n\n"
        f"Your cab has been booked with SDR Tours and Travels! Our travel desk will call you shortly with your driver details and final confirmation.\n\n"
        + "\n".join(f"{k}: {v}" for k, v in rows if v)
        + f"\n\nTrack your booking: {track_url}\nHelpdesk: {HELPDESK_PHONE}\n"
    )
    body = _render_html(
        heading="Your Cab Has Been Booked!",
        greeting=f"Hi {transfer.name},",
        intro="Your cab has been booked with SDR Tours and Travels. We have received your pickup and drop details and our team will contact you shortly with driver details.",
        rows=rows,
        note="Your final fare and assigned driver details will be shared upon confirmation.",
        cta_label="Track Your Ride",
        cta_url=track_url,
    )
    send_email(
        transfer.email,
        f"Your Cab Has Been Booked ({transfer.ref}) — SDR Tours and Travels",
        plain,
        body,
    )


def send_new_cab_alert_to_agents(transfer, agent_emails: list[str]) -> None:
    if not agent_emails:
        return
    accept_url = f"{PUBLIC_SITE_URL}/admin/transfers"
    rows = [
        ("Booking Reference", transfer.ref),
        ("Pickup", transfer.fromPlace),
        ("Drop", transfer.toPlace),
        ("Trip Type", transfer.tripType),
        ("Pickup Date", transfer.travelDate),
        ("Vehicle", f"{transfer.vehicleType} ({transfer.passengers} pax)"),
        ("Details / Estimate", transfer.notes or ""),
    ]
    plain = (
        f"New cab booking available to accept!\n\n"
        + "\n".join(f"{k}: {v}" for k, v in rows if v)
        + f"\n\nAccept this ride first: {accept_url}\n"
    )
    body = _render_html(
        heading="New Cab Ride Available!",
        greeting="Hello Driver / Agent,",
        intro="A customer just booked a new cab ride. The first available agent to accept will be assigned to this trip.",
        rows=rows,
        note="Open the Travel Desk to accept this ride before another agent takes it.",
        cta_label="Open & Accept Ride",
        cta_url=accept_url,
    )
    for addr in agent_emails:
        send_email(
            addr,
            f"New Ride Available ({transfer.ref}) — Accept Now",
            plain,
            body,
        )


def send_cab_driver_assigned(transfer) -> None:
    track_url = f"{PUBLIC_SITE_URL}/track?ref={transfer.ref}"
    vehicle_line = " · ".join(
        p for p in [transfer.assignedVehicleName, transfer.assignedVehicleNumber] if p
    )
    rows = [
        ("Booking Reference", transfer.ref),
        ("Pickup OTP", getattr(transfer, "pickupOtp", None) or ""),
        ("Pickup", transfer.fromPlace),
        ("Drop", transfer.toPlace),
        ("Pickup Date", transfer.travelDate),
        ("Assigned Driver", transfer.assignedAgentName or "Assigned"),
        ("Vehicle Details", vehicle_line or transfer.vehicleType),
        ("Status", transfer.status),
    ]
    otp_note = (
        f"Share Pickup OTP {transfer.pickupOtp} with your driver ONLY when you board the cab."
        if getattr(transfer, "pickupOtp", None)
        else "Please be ready at your pickup location 10 minutes before your scheduled pickup time."
    )
    plain = (
        f"Hi {transfer.name},\n\n"
        f"A driver has been assigned for your upcoming cab trip!\n\n"
        + "\n".join(f"{k}: {v}" for k, v in rows if v)
        + f"\n\n{otp_note}\nTrack your booking: {track_url}\nHelpdesk: {HELPDESK_PHONE}\n"
    )
    body = _render_html(
        heading="Driver Assigned for Your Cab",
        greeting=f"Hi {transfer.name},",
        intro="Your cab is confirmed and a verified driver has been assigned to your trip.",
        rows=rows,
        note=otp_note,
        cta_label="Track Your Ride",
        cta_url=track_url,
    )
    send_email(
        transfer.email,
        f"Driver Assigned ({transfer.ref}) — SDR Tours and Travels",
        plain,
        body,
    )


def send_cab_status_updated(transfer) -> None:
    is_completed = transfer.status == "COMPLETED"
    action_url = f"{PUBLIC_SITE_URL}/rate?ref={transfer.ref}" if is_completed else f"{PUBLIC_SITE_URL}/track?ref={transfer.ref}"
    action_label = "Rate Your Driver (★)" if is_completed else "View Ride Status"
    rows = [
        ("Booking Reference", transfer.ref),
        ("Route", f"{transfer.fromPlace} → {transfer.toPlace}"),
        ("Pickup Date", transfer.travelDate),
        ("Vehicle", transfer.vehicleType),
        ("Status", transfer.status),
    ]
    status_msg = {
        "CONTACTED": "Our travel desk has attempted to reach you regarding your cab request. Please call us back if you missed our call.",
        "CONFIRMED": "Your cab booking is confirmed! We will share your driver details before pickup.",
        "ON_TRIP": "Your trip has started! Have a safe and comfortable journey with SDR Tours and Travels.",
        "COMPLETED": "Thank you for travelling with SDR Tours and Travels! We'd love your quick feedback — tap below to rate your driver.",
        "CANCELLED": "Your cab booking has been cancelled. If this was a mistake or you'd like to rebook, please reach out to our helpdesk.",
    }.get(transfer.status, f"Your cab booking status has been updated to {transfer.status}.")
    plain = (
        f"Hi {transfer.name},\n\n{status_msg}\n\n"
        + "\n".join(f"{k}: {v}" for k, v in rows if v)
        + f"\n\n{action_label}: {action_url}\nHelpdesk: {HELPDESK_PHONE}\n"
    )
    body = _render_html(
        heading=f"Cab Booking {transfer.status.replace('_', ' ').title()}",
        greeting=f"Hi {transfer.name},",
        intro=status_msg,
        rows=rows,
        cta_label=action_label,
        cta_url=action_url,
    )
    send_email(
        transfer.email,
        f"Cab Booking {transfer.status.replace('_', ' ').title()} ({transfer.ref}) — SDR Tours and Travels",
        plain,
        body,
    )


def send_contact_acknowledgement(name: str, email: str, message: str) -> None:
    rows = [("Your Message", message[:300])]
    plain = (
        f"Hi {name},\n\n"
        f"Thanks for contacting SDR Tours and Travels. We received your message and our team will reply shortly.\n\n"
        f"Message: {message}\n\nHelpdesk: {HELPDESK_PHONE}\n"
    )
    body = _render_html(
        heading="We Received Your Message",
        greeting=f"Hi {name},",
        intro="Thank you for reaching out to SDR Tours and Travels. A member of our travel desk will get back to you shortly.",
        rows=rows,
        cta_label="Visit Website",
        cta_url=PUBLIC_SITE_URL,
    )
    send_email(
        email,
        "We Received Your Inquiry — SDR Tours and Travels",
        plain,
        body,
    )


def send_newsletter_welcome(email: str) -> None:
    plain = (
        "Hi there,\n\n"
        "Thank you for subscribing to SDR Tours and Travels! You will now receive our latest tour departures, offers, and travel updates.\n\n"
        f"Explore packages: {PUBLIC_SITE_URL}/packages\nHelpdesk: {HELPDESK_PHONE}\n"
    )
    body = _render_html(
        heading="Welcome to SDR Tours and Travels!",
        greeting="Hello traveller,",
        intro="You are now subscribed to our updates. Look forward to curated tour departures, seasonal offers, and cab deals across India.",
        cta_label="Explore Tour Packages",
        cta_url=f"{PUBLIC_SITE_URL}/packages",
    )
    send_email(
        email,
        "Welcome to SDR Tours and Travels!",
        plain,
        body,
    )


def send_admin_new_tour_booking(booking) -> None:
    admin_to = os.getenv("ADMIN_ALERT_EMAIL", ADMIN_ALERT_EMAIL).strip()
    if not admin_to:
        return
    admin_url = f"{PUBLIC_SITE_URL}/admin/bookings"
    rows = [
        ("Booking Reference", booking.ref),
        ("Customer", booking.name),
        ("Mobile", f"+91 {booking.mobile}"),
        ("Email", booking.email),
        ("Tour Package", booking.packageTitle),
        ("Departure Date", booking.date),
        ("Travellers", f"{booking.adults} adult(s), {booking.children} child(ren)"),
        ("Notes", booking.notes or ""),
    ]
    plain = (
        f"New tour booking received!\n\n"
        + "\n".join(f"{k}: {v}" for k, v in rows if v)
        + f"\n\nManage bookings: {admin_url}\n"
    )
    body = _render_html(
        heading="New Tour Booking Alert",
        greeting="Hello Super Admin,",
        intro="A customer just submitted a new tour booking request on SDR Tours and Travels.",
        rows=rows,
        cta_label="Open Tour Bookings",
        cta_url=admin_url,
    )
    send_email(
        admin_to,
        f"[ADMIN] New Tour Booking ({booking.ref}) — {booking.name}",
        plain,
        body,
        reply_to=booking.email,
    )


def send_admin_new_cab_booking(transfer) -> None:
    admin_to = os.getenv("ADMIN_ALERT_EMAIL", ADMIN_ALERT_EMAIL).strip()
    if not admin_to:
        return
    admin_url = f"{PUBLIC_SITE_URL}/admin/transfers"
    rows = [
        ("Booking Reference", transfer.ref),
        ("Customer", transfer.name),
        ("Mobile", f"+91 {transfer.mobile}"),
        ("Email", transfer.email),
        ("Pickup", transfer.fromPlace),
        ("Drop", transfer.toPlace),
        ("Trip Type", transfer.tripType),
        ("Pickup Date", transfer.travelDate),
        ("Return Date", transfer.returnDate or ""),
        ("Vehicle", f"{transfer.vehicleType} ({transfer.passengers} pax)"),
        ("Details / Estimate", transfer.notes or ""),
    ]
    plain = (
        f"New cab booking received!\n\n"
        + "\n".join(f"{k}: {v}" for k, v in rows if v)
        + f"\n\nManage cab dispatch: {admin_url}\n"
    )
    body = _render_html(
        heading="New Cab Booking Alert",
        greeting="Hello Super Admin,",
        intro="A customer just booked a cab ride. Active agents have also been notified to accept it.",
        rows=rows,
        cta_label="Open Cab Dispatch",
        cta_url=admin_url,
    )
    send_email(
        admin_to,
        f"[ADMIN] New Cab Booking ({transfer.ref}) — {transfer.fromPlace} → {transfer.toPlace}",
        plain,
        body,
        reply_to=transfer.email,
    )


def send_admin_cab_accepted(transfer) -> None:
    admin_to = os.getenv("ADMIN_ALERT_EMAIL", ADMIN_ALERT_EMAIL).strip()
    if not admin_to:
        return
    admin_url = f"{PUBLIC_SITE_URL}/admin/transfers"
    vehicle_line = " · ".join(
        p for p in [transfer.assignedVehicleName, transfer.assignedVehicleNumber] if p
    )
    rows = [
        ("Booking Reference", transfer.ref),
        ("Accepted By", transfer.assignedAgentName or "Agent"),
        ("Vehicle", vehicle_line or transfer.vehicleType),
        ("Customer", f"{transfer.name} (+91 {transfer.mobile})"),
        ("Route", f"{transfer.fromPlace} → {transfer.toPlace}"),
        ("Pickup Date", transfer.travelDate),
        ("Status", transfer.status),
    ]
    plain = (
        f"Ride {transfer.ref} was accepted by {transfer.assignedAgentName}.\n\n"
        + "\n".join(f"{k}: {v}" for k, v in rows if v)
        + f"\n\nView dispatch: {admin_url}\n"
    )
    body = _render_html(
        heading="Cab Ride Accepted by Agent",
        greeting="Hello Super Admin,",
        intro=f"{transfer.assignedAgentName or 'An agent'} has accepted cab booking {transfer.ref}. The customer has been notified automatically.",
        rows=rows,
        cta_label="View Cab Dispatch",
        cta_url=admin_url,
    )
    send_email(
        admin_to,
        f"[ADMIN] Ride Accepted ({transfer.ref}) by {transfer.assignedAgentName or 'Agent'}",
        plain,
        body,
    )


def send_admin_contact_inquiry(name: str, email: str, message: str) -> None:
    admin_to = os.getenv("ADMIN_ALERT_EMAIL", ADMIN_ALERT_EMAIL).strip()
    if not admin_to:
        return
    rows = [
        ("Name", name),
        ("Email", email),
        ("Message", message),
    ]
    plain = (
        f"New contact inquiry from {name} ({email}):\n\n{message}\n"
    )
    body = _render_html(
        heading="New Contact Inquiry",
        greeting="Hello Super Admin,",
        intro="A visitor submitted a message through the Contact form. Reply directly to this email to respond to the customer.",
        rows=rows,
        cta_label="Open Travel Desk",
        cta_url=f"{PUBLIC_SITE_URL}/admin",
    )
    send_email(
        admin_to,
        f"[ADMIN] New Inquiry from {name}",
        plain,
        body,
        reply_to=email,
    )
