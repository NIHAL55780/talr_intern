"""Application configuration loaded from environment variables."""

from pathlib import Path

from dotenv import load_dotenv
import os

# Load backend/.env (same folder as this package's parent)
_backend_dir = Path(__file__).resolve().parent.parent
load_dotenv(_backend_dir / ".env")

GROQ_API_KEY: str = (os.getenv("GROQ_API_KEY") or "").strip()

# Reliable default on Groq Cloud; good mix of quality + JSON adherence
GROQ_MODEL: str = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile").strip()

# Used in hiring outreach drafts (override via env if needed)
APPLICANT_NAME: str = (os.getenv("APPLICANT_NAME") or "Nihal Sinha").strip()

def _normalize_gmail_app_password(raw: str | None) -> str:
    """
    Google App Passwords are 16 characters, often displayed with spaces.
    SMTP login expects the password without spaces; also strips accidental
    newlines from copy-paste.
    """
    return "".join((raw or "").split())


# Gmail SMTP (use an App Password, not your normal Gmail password — see mail service comments)
EMAIL_ADDRESS: str = (os.getenv("EMAIL_ADDRESS") or "").strip()
EMAIL_APP_PASSWORD: str = _normalize_gmail_app_password(os.getenv("EMAIL_APP_PASSWORD"))
