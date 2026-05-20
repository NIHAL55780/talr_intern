import type { AnalyzeResult, SendEmailResponse } from "./types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://127.0.0.1:8000";

function formatErrorDetail(detail: unknown): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (item && typeof item === "object" && "msg" in item) {
          return String((item as { msg?: string }).msg ?? item);
        }
        return JSON.stringify(item);
      })
      .join("; ");
  }
  if (detail && typeof detail === "object") return JSON.stringify(detail);
  return "Unknown error";
}

export async function analyzePost(postText: string): Promise<AnalyzeResult> {
  const res = await fetch(`${API_BASE}/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ post_text: postText }),
  });

  if (!res.ok) {
    let message = `Something went wrong (${res.status}).`;
    try {
      const data: unknown = await res.json();
      if (data && typeof data === "object" && "detail" in data) {
        message = formatErrorDetail(
          (data as { detail: unknown }).detail,
        );
      }
    } catch {
      /* use default message */
    }
    throw new Error(message);
  }

  return res.json() as Promise<AnalyzeResult>;
}

export async function sendOutreachEmail(payload: {
  recipient_email: string;
  email_content: string;
  subject: string;
}): Promise<SendEmailResponse> {
  const res = await fetch(`${API_BASE}/send-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    let message = `Something went wrong (${res.status}).`;
    try {
      const data: unknown = await res.json();
      if (data && typeof data === "object" && "detail" in data) {
        message = formatErrorDetail((data as { detail: unknown }).detail);
      }
    } catch {
      /* use default message */
    }
    throw new Error(message);
  }

  return res.json() as Promise<SendEmailResponse>;
}
