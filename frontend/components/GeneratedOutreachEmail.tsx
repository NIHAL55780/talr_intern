"use client";

import { useState } from "react";
import { copyToClipboard } from "@/lib/copyToClipboard";

type Props = {
  body: string;
};

export function GeneratedOutreachEmail({ body }: Props) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  async function handleCopy() {
    setCopyError(false);
    const ok = await copyToClipboard(body);
    if (!ok) {
      setCopyError(true);
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section className="rounded-2xl border border-indigo-100 bg-gradient-to-b from-indigo-50/80 to-white p-6 shadow-sm ring-1 ring-indigo-100/80">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <h2 className="text-lg font-semibold text-slate-900">
          Generated Outreach Email
        </h2>
        <button
          type="button"
          onClick={handleCopy}
          className="shrink-0 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-sm font-medium text-indigo-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>
      <p className="mt-1 text-xs text-slate-500">
        Review and edit if needed before sending. Use Send Email below when a
        recruiter address is available.
      </p>
      {copyError && (
        <p className="mt-2 text-xs text-red-600" role="alert">
          Could not copy. Select the text below and copy manually (Ctrl+C).
        </p>
      )}
      <pre className="mt-4 max-h-[min(24rem,50vh)] overflow-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-white px-4 py-3 font-sans text-sm leading-relaxed text-slate-800 shadow-inner">
        {body}
      </pre>
    </section>
  );
}
