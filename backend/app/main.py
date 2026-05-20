import logging

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.schemas import AnalyzeRequest, AnalyzeResponse, SendEmailRequest, SendEmailResponse
from app.services.analysis import AnalysisError, analyze_linkedin_post
from app.services.smtp_send import MailSendError, send_email_gmail

logger = logging.getLogger(__name__)

app = FastAPI(
    title="LinkedIn Post Analyzer API",
    description="Backend that analyzes LinkedIn posts with Groq.",
    version="0.2.0",
)

# CORS: browsers block cross-origin responses unless this middleware adds headers.
# Regex allows http://localhost:PORT and http://127.0.0.1:PORT (Next may use either).
# allow_credentials=False avoids stricter preflight rules; this API does not use cookies.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        # Tampermonkey / page fetch from linkedin.com (if not using GM_xmlhttpRequest)
        "https://www.linkedin.com",
    ],
    allow_origin_regex=r"^http://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root() -> dict[str, str]:
    return {
        "message": "LinkedIn Post Analyzer API",
        "health": "/health",
        "docs": "/docs",
        "send_email": "/send-email",
    }


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze(body: AnalyzeRequest) -> AnalyzeResponse:
    try:
        return analyze_linkedin_post(body.post_text)
    except AnalysisError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc


@app.post("/send-email", response_model=SendEmailResponse)
def send_email(body: SendEmailRequest) -> SendEmailResponse:
    """Send a plain-text email through Gmail SMTP (credentials from .env)."""
    try:
        send_email_gmail(
            recipient_email=str(body.recipient_email),
            subject=body.subject,
            body=body.email_content,
        )
    except MailSendError as exc:
        raise HTTPException(status_code=exc.status_code, detail=str(exc)) from exc
    except Exception as exc:
        # Return a proper JSON error so the browser still receives CORS headers
        # (uncaught 500s can surface in DevTools as a CORS error).
        logger.exception("Unexpected error in /send-email")
        raise HTTPException(
            status_code=500,
            detail="Unexpected error while sending email. Check server logs.",
        ) from exc

    return SendEmailResponse(success=True)
