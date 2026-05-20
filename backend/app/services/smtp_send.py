"""
Send outbound mail through Gmail using SMTP.

What SMTP is:
    Simple Mail Transfer Protocol — the standard way programs hand off email to
    a mail server. We connect to Gmail's server, authenticate, and ask it to deliver
    the message to the recipient.

    This module builds the message with email.mime.text.MIMEText (plain UTF-8 body),
    then sends it via smtplib.

Gmail "App Passwords":
    Google accounts with 2-Step Verification can create a 16-character App Password
    for "Mail" / your device. Use that value for EMAIL_APP_PASSWORD — NOT your
    normal Gmail sign-in password (Google will block basic SMTP login otherwise).

Secure environment variables:
    Keep EMAIL_ADDRESS and EMAIL_APP_PASSWORD only in backend/.env (never commit
    .env to git). dotenv loads them at runtime; do not log or return them in API
    responses.
"""

from __future__ import annotations

import logging
import smtplib
import ssl
from email.mime.text import MIMEText

from app.config import EMAIL_ADDRESS, EMAIL_APP_PASSWORD

logger = logging.getLogger(__name__)

_GMAIL_SMTP_AUTH_HELP = (
    "Gmail rejected SMTP login. Check: (1) EMAIL_ADDRESS is the exact Gmail that owns the App Password. "
    "(2) EMAIL_APP_PASSWORD is a 16-character App Password from Google Account → Security → "
    "2-Step Verification → App passwords (https://myaccount.google.com/apppasswords) — not your normal Gmail password. "
    "(3) 2-Step Verification must be ON before App Passwords appear. "
    "(4) In .env use straight quotes only, no spaces around '='. "
    "If it still fails, generate a fresh App Password and restart uvicorn."
)


def _smtp_auth_error_detail(exc: smtplib.SMTPAuthenticationError) -> str:
    parts = [_GMAIL_SMTP_AUTH_HELP]
    code = getattr(exc, "smtp_code", None)
    err = getattr(exc, "smtp_error", None)
    if code is not None:
        err_txt: str
        if isinstance(err, (bytes, bytearray)):
            err_txt = bytes(err).decode(errors="replace").strip()
        elif err is not None:
            err_txt = str(err).strip()
        else:
            err_txt = ""
        if err_txt:
            parts.append(f"Server response: {code} {err_txt}")
    return " ".join(parts)


class MailSendError(Exception):
    """Raised when the message could not be sent; carries an HTTP-style status code."""

    def __init__(self, message: str, status_code: int = 502) -> None:
        self.status_code = status_code
        super().__init__(message)


def send_email_gmail(
    *,
    recipient_email: str,
    subject: str,
    body: str,
) -> None:
    """
    Send a plain-text email via smtp.gmail.com:587 (STARTTLS).

    Raises MailSendError on missing configuration or SMTP failures.
    """
    if not EMAIL_ADDRESS or not EMAIL_APP_PASSWORD:
        raise MailSendError(
            "Email is not configured. Set EMAIL_ADDRESS and EMAIL_APP_PASSWORD in backend/.env.",
            status_code=503,
        )

    msg = MIMEText(body, "plain", "utf-8")
    msg["Subject"] = subject.strip()
    msg["From"] = EMAIL_ADDRESS
    msg["To"] = recipient_email.strip()

    context = ssl.create_default_context()

    try:
        with smtplib.SMTP("smtp.gmail.com", 587, timeout=30) as smtp:
            smtp.ehlo()
            smtp.starttls(context=context)
            smtp.ehlo()
            smtp.login(EMAIL_ADDRESS, EMAIL_APP_PASSWORD)
            smtp.send_message(msg)
    except smtplib.SMTPAuthenticationError as exc:
        logger.warning("Gmail SMTP authentication failed: %s", exc)
        raise MailSendError(_smtp_auth_error_detail(exc), status_code=502) from exc
    except smtplib.SMTPRecipientsRefused as exc:
        logger.warning("Recipient refused by SMTP server: %s", exc)
        raise MailSendError(
            "The recipient address was rejected by the mail server.",
            status_code=400,
        ) from exc
    except smtplib.SMTPException as exc:
        logger.warning("SMTP error while sending: %s", exc)
        raise MailSendError(
            "Could not send email due to an SMTP error. Try again later.",
            status_code=502,
        ) from exc
    except OSError as exc:
        logger.warning("Network error while sending mail: %s", exc)
        raise MailSendError(
            "Network error while contacting the mail server.",
            status_code=502,
        ) from exc
