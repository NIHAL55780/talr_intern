"""
LinkedIn post analysis via Groq.

This module ties together:
- Prompt engineering: instructions + output shape so the model returns usable JSON.
- AI classification: choosing one high-level category from a closed set.
- Structured extraction: turning model text into validated fields (company, role, email, etc.).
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

from app.config import GROQ_API_KEY, GROQ_MODEL
from app.schemas import POST_CATEGORIES, AnalyzeResponse
from app.services.outreach import generate_hiring_outreach_email

logger = logging.getLogger(__name__)


class AnalysisError(Exception):
    """Raised when analysis cannot complete; carries an HTTP-style status code."""

    def __init__(self, message: str, status_code: int = 502) -> None:
        self.status_code = status_code
        super().__init__(message)


_JSON_FENCE = re.compile(
    r"```(?:json)?\s*([\s\S]*?)\s*```",
    re.IGNORECASE,
)


def _optional_str(value: Any) -> str | None:
    """Normalize model output to a real string or JSON null (missing / unknown)."""
    if value is None:
        return None
    if isinstance(value, str):
        s = value.strip()
        if not s or s.lower() in ("null", "none", "n/a", "unknown"):
            return None
        return s
    return str(value).strip() or None


def _first_email(text: str) -> str | None:
    """Pull a single email if the model wrapped it in markdown or extra words."""
    m = re.search(r"[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}", text)
    return m.group(0) if m else None


def _normalize_email(value: str | None) -> str | None:
    if not value:
        return None
    found = _first_email(value)
    return found


def _normalize_category(value: str | None) -> str | None:
    """
    AI classification output must map to our fixed category list.
    If the model drifts, fall back to "Other" instead of failing the request.
    """
    cat = _optional_str(value)
    if cat is None:
        return None
    if cat in POST_CATEGORIES:
        return cat
    return "Other"


def _build_messages(post_text: str) -> list[dict[str, str]]:
    """
    Prompt engineering: give the model a clear role, rules, and exact JSON keys.

    We ask for JSON only so downstream code can parse reliably; we also list
    allowed categories explicitly to reduce hallucinated labels.
    """
    allowed = ", ".join(sorted(POST_CATEGORIES))
    system = (
        "You are an assistant that reads LinkedIn posts for recruiters and marketers. "
        "You never send emails or contact people; you only read text and report findings."
    )
    user = f"""Analyze the LinkedIn post below.

Rules:
- Pick exactly one category for the whole post from this list only: {allowed}.
- Extract company name, job role/title, and email only if clearly stated in the post.
- If something is not clearly present, use JSON null for that field (not the string "null").
- "reasoning" should briefly explain why you chose the category and what you extracted (1-4 sentences).

Return a single JSON object with exactly these keys and no others:
{{
  "category": string or null,
  "company": string or null,
  "role": string or null,
  "email": string or null,
  "reasoning": string or null
}}

LinkedIn post:
---
{post_text}
---
"""
    return [
        {"role": "system", "content": system},
        {"role": "user", "content": user},
    ]


def _extract_json_object(raw_text: str) -> dict[str, Any]:
    """
    Structured extraction: the model may return raw JSON or wrap it in a markdown fence.

    We try strict parse first, then strip a ```json ... ``` block, then locate the
    outermost JSON object as a last resort.
    """
    text = (raw_text or "").strip()
    if not text:
        raise AnalysisError("The model returned an empty response.", status_code=502)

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

    # Last resort: first {...} span
    start, end = text.find("{"), text.rfind("}")
    if start != -1 and end != -1 and end > start:
        snippet = text[start : end + 1]
        try:
            data = json.loads(snippet)
            if isinstance(data, dict):
                return data
        except json.JSONDecodeError as exc:
            raise AnalysisError(
                "Could not parse JSON from the model response.",
                status_code=502,
            ) from exc

    raise AnalysisError("Model response was not valid JSON.", status_code=502)


def _response_to_payload(data: dict[str, Any]) -> dict[str, Any]:
    """Map parsed JSON into the shape expected by AnalyzeResponse."""
    return {
        "category": _normalize_category(data.get("category")),
        "company": _optional_str(data.get("company")),
        "role": _optional_str(data.get("role")),
        "email": _normalize_email(_optional_str(data.get("email"))),
        "reasoning": _optional_str(data.get("reasoning")),
    }


def _call_groq(client: Groq, messages: list[dict[str, str]]):
    """
    Call the chat API. Prefer JSON mode for cleaner structured extraction; if the
    model rejects that parameter, retry once without it.
    """
    common: dict[str, Any] = dict(model=GROQ_MODEL, messages=messages, temperature=0.2)
    try:
        return client.chat.completions.create(
            **common,
            response_format={"type": "json_object"},
        )
    except BadRequestError:
        logger.info(
            "Retrying Groq call without response_format (model may not support JSON mode).",
        )
        return client.chat.completions.create(**common)


def analyze_linkedin_post(post_text: str) -> AnalyzeResponse:
    """
    Call Groq, parse JSON, validate with Pydantic, and return a structured result.

    Raises AnalysisError for configuration issues, bad upstream responses, or malformed JSON.
    """
    if not GROQ_API_KEY:
        raise AnalysisError(
            "GROQ_API_KEY is missing. Add it to backend/.env (see .env.example).",
            status_code=503,
        )

    client = Groq(api_key=GROQ_API_KEY)
    messages = _build_messages(post_text)

    try:
        completion = _call_groq(client, messages)
    except AuthenticationError as exc:
        logger.warning("Groq authentication failed: %s", exc)
        raise AnalysisError(
            "Groq rejected the API key. Check GROQ_API_KEY in backend/.env.",
            status_code=502,
        ) from exc
    except RateLimitError as exc:
        logger.warning("Groq rate limit: %s", exc)
        raise AnalysisError(
            "Groq rate limit reached. Try again in a moment.",
            status_code=503,
        ) from exc
    except APIStatusError as exc:
        logger.warning("Groq API status error: %s", exc)
        raise AnalysisError(
            "Groq returned an error. Check your API key, quota, or model name.",
            status_code=502,
        ) from exc
    except APIError as exc:
        logger.warning("Groq API error: %s", exc)
        raise AnalysisError(
            "Groq request failed. Try again in a moment.",
            status_code=502,
        ) from exc
    except Exception as exc:
        logger.exception("Unexpected Groq client error")
        raise AnalysisError(
            "Unexpected error while calling Groq.",
            status_code=502,
        ) from exc

    choice = completion.choices[0] if completion.choices else None
    if choice is None or choice.message is None:
        raise AnalysisError("Invalid API response: no choices from Groq.", status_code=502)

    content = choice.message.content
    if not content or not str(content).strip():
        raise AnalysisError("Invalid API response: empty message content.", status_code=502)

    parsed = _extract_json_object(str(content))
    payload = _response_to_payload(parsed)

    try:
        result = AnalyzeResponse.model_validate(payload)
    except Exception as exc:
        raise AnalysisError(
            "Parsed JSON did not match the expected response shape.",
            status_code=502,
        ) from exc

    generated_email: str | None = None
    if result.category == "Hiring Post":
        try:
            generated_email = generate_hiring_outreach_email(
                client,
                post_text=post_text,
                role=result.role,
                company=result.company,
            )
        except Exception as exc:
            logger.warning(
                "Outreach email generation failed; returning null for generated_email: %s",
                exc,
            )
            generated_email = None

    return result.model_copy(update={"generated_email": generated_email})
