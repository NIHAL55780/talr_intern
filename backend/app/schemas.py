from pydantic import BaseModel, ConfigDict, EmailStr, Field


class AnalyzeRequest(BaseModel):
    post_text: str = Field(..., min_length=1, description="Raw LinkedIn post text")


POST_CATEGORIES: frozenset[str] = frozenset(
    (
        "Hiring Post",
        "Advertisement",
        "Motivational",
        "Educational",
        "Networking",
        "Other",
    )
)


class AnalyzeResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")

    category: str | None = None
    company: str | None = None
    role: str | None = None
    email: str | None = None
    reasoning: str | None = None
    generated_email: str | None = None


class SendEmailRequest(BaseModel):
    recipient_email: EmailStr
    email_content: str = Field(..., min_length=1)
    subject: str = Field(..., min_length=1, max_length=998)


class SendEmailResponse(BaseModel):
    success: bool = True
