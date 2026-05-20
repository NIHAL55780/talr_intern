"use client";

import { useEffect, useState } from "react";
import { sendOutreachEmail } from "@/lib/api";

type Props = {
  recipientEmail: string;
  emailContent: string;
  subject: string;
};

export function SendGeneratedEmail({
  recipientEmail,
  emailContent,
  subject,
}: Props) {
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);

  useEffect(() => {
    setSuccess(null);
    setSendError(null);
  }, [recipientEmail, emailContent, subject]);

  async function handleSend() {
    setSending(true);
    setSuccess(null);
    setSendError(null);
    try {
      const data = await sendOutreachEmail({
        recipient_email: recipientEmail,
        email_content: emailContent,
        subject,
      });
      if (data.success) {
        setSuccess("Email sent successfully.");
      } else {
        setSendError("The server did not confirm the send.");
      }
    } catch (e) {
      setSendError(
        e instanceof Error
          ? e.message
          : "Could not send email. Check the backend and your Gmail settings.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/40 px-4 py-3">
      <button
        type="button"
        onClick={handleSend}
        disabled={sending}
        className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {sending ? "Sending..." : "Send Email"}
      </button>
      <p className="mt-2 text-xs text-slate-600">
        Sends from your configured Gmail account to{" "}
        <span className="font-medium text-slate-800">{recipientEmail}</span>.
      </p>
      {success && (
        <p
          className="mt-2 text-sm font-medium text-emerald-800"
          role="status"
        >
          {success}
        </p>
      )}
      {sendError && (
        <p className="mt-2 text-sm text-red-700" role="alert">
          {sendError}
        </p>
      )}
    </div>
  );
}
