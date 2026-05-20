"""
Hiring-post outreach: a second Groq call that drafts a professional email.

Prompt engineering focuses on tone (concise, professional), explicit inclusion of
the target role, the applicant's backend/AI/full-stack experience, and signing
with the configured name. This module only generates text — it does not send mail.
"""

from __future__ import annotations

import json
import logging
import re
from typing import Any

from groq import (
    APIError,
    APIStatusError,
    AuthenticationError,
    BadRequestError,
    Groq,
    RateLimitError,
)

from app.config import APPLICANT_NAME, GROQ_MODEL

logger = logging.getLogger(__name__)

_JSON_FENCE = re.compile(
    r"```(?:json)?\s*([\s\S]*?)\s*```",
    re.IGNORECASE,
)


def _call_groq(client: Groq, messages: list[dict[str, str]]):
    common: dict[str, Any] = dict(model=GROQ_MODEL, messages=messages, temperature=0.35)
    try:
        return client.chat.completions.create(
            **common,
            response_format={"type": "json_object"},
        )
    except BadRequestError:
        return client.chat.completions.create(**common)


def _extract_json_object(raw_text: str) -> dict[str, Any]:
    text = (raw_text or "").strip()
    if not text:
        raise ValueError("Empty model response")

    candidates = [text]
    m = _JSON_FENCE.search(text)
    if m:
        candidates.append(m.group(1).strip())

    for candidate in candidates:
        try:
            data = json.loads(candidate)
            if isinstance(data, dict):
                return data
        except json.JSONDecodeError:
            continue

    start, end = text.find("{"), text.rfind("}")
    if start != -1 and end != -1 and end > start:
        try:
            data = json.loads(text[start : end + 1])
            if isinstance(data, dict):
                return data
        except json.JSONDecodeError:
            pass

    raise ValueError("Could not parse JSON from outreach model response")


def _build_outreach_messages(
    *,
    post_text: str,
    role: str | None,
    company: str | None,
) -> list[dict[str, str]]:
    """
    Prompt engineering for outreach: anchor on the hiring post, the role, and a
    credible self-intro (backend, AI, full-stack) without inventing employers.
    """
    role_line = role or "the role mentioned in the post"
    company_line = company or "your organization"
    system = (
        "You write short, professional job inquiry emails. "
        "You never fabricate employers or credentials beyond what you are told. "
        "Output must be JSON only."
    )
    user = f"""Write a concise professional outreach email from the applicant below.

Applicant name (sign the email exactly with this name): {APPLICANT_NAME}

Requirements:
- Reference the specific role: {role_line}.
- Mention interest or experience relevant to backend development, AI, and full-stack work (one clear sentence).
- Keep the body brief (roughly 120–220 words), professional, and easy to skim.
- Do not invent job history or companies not implied below.
- End with a polite closing and the applicant's name.
- Do not add a separate "Subject:" line unless you include it as the first line of generated_email; prefer body-only if unsure.

Context — original LinkedIn hiring post:
---
{post_text}
---

Target company (if known): {company_line}

Return a single JSON object with exactly one key:
{{ "generated_email": string }}

Use a single string value that contains the full email (plain text, use \\n for line breaks).
"""
    return [
        {"role": "system", "content": system},
        {"role": "user", "content": user},
    ]


def generate_hiring_outreach_email(
    client: Groq,
    *,
    post_text: str,
    role: str | None,
    company: str | None,
) -> str:
    """
    Call Groq to draft outreach. Raises on hard failures; caller may catch and use null.
    """
    messages = _build_outreach_messages(post_text=post_text, role=role, company=company)

    try:
        completion = _call_groq(client, messages)
    except (AuthenticationError, RateLimitError, APIStatusError, APIError) as exc:
        logger.warning("Groq outreach API error: %s", exc)
        raise
    except Exception as exc:
        logger.exception("Unexpected Groq error during outreach generation")
        raise RuntimeError("Outreach Groq call failed") from exc

    choice = completion.choices[0] if completion.choices else None
    if choice is None or choice.message is None:
        raise ValueError("No completion choice for outreach")

    content = choice.message.content
    if not content or not str(content).strip():
        raise ValueError("Empty outreach message content")

    data = _extract_json_object(str(content))
    raw = data.get("generated_email")
    if not isinstance(raw, str) or not raw.strip():
        raise ValueError("Missing or invalid generated_email in JSON")

    return raw.strip()
