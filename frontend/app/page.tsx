"use client";

import { useState } from "react";
import { GeneratedOutreachEmail } from "@/components/GeneratedOutreachEmail";
import { SendGeneratedEmail } from "@/components/SendGeneratedEmail";
import { analyzePost } from "@/lib/api";
import { buildOutreachSubject } from "@/lib/emailSubject";
import type { AnalyzeResult } from "@/lib/types";

export default function HomePage() {
  const [postText, setPostText] = useState("");
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSendEmail =
    !!result &&
    result.category === "Hiring Post" &&
    !!result.email &&
    !!result.generated_email;

  async function handleAnalyze() {
    const text = postText.trim();
    if (!text) {
      setError("Please paste some post text first.");
      setResult(null);
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await analyzePost(text);
      setResult(data);
    } catch (e) {
      setResult(null);
      setError(
        e instanceof Error
          ? e.message
          : "Could not reach the server. Is the backend running on port 8000?",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col px-4 py-12 sm:px-6 lg:px-8">
      <header className="mb-10 text-center">
        <p className="mb-2 text-sm font-medium uppercase tracking-wide text-slate-500">
          Groq-powered analysis
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          LinkedIn Post Analyzer
        </h1>
        <p className="mt-3 text-base text-slate-600">
          Paste your post and click Analyze. For hiring posts with a recruiter
          email, you can send the draft through Gmail (configure backend env).
        </p>
      </header>

      <section className="flex flex-1 flex-col gap-8">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm shadow-slate-200/50 ring-1 ring-slate-100">
          <label
            htmlFor="post-input"
            className="mb-3 block text-sm font-medium text-slate-700"
          >
            Your LinkedIn post
          </label>
          <textarea
            id="post-input"
            value={postText}
            onChange={(e) => setPostText(e.target.value)}
            placeholder="Paste your LinkedIn post here…"
            rows={12}
            disabled={loading}
            className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60"
          />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              {postText.length} characters
            </p>
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={loading}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 active:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Analyze Post
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm ring-1 ring-slate-100">
          <h2 className="text-lg font-semibold text-slate-800">Results</h2>

          {loading && (
            <p className="mt-4 text-sm font-medium text-indigo-600">
              Analyzing...
            </p>
          )}

          {!loading && error && (
            <p
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
              role="alert"
            >
              {error}
            </p>
          )}

          {!loading && !error && !result && (
            <p className="mt-4 text-sm text-slate-500">
              Run an analysis to see category, company, role, email, and reasoning
              here. Hiring posts may include a generated outreach email.
            </p>
          )}

          {!loading && result && (
            <div className="mt-4 space-y-6 text-sm">
              <dl className="grid gap-3 sm:grid-cols-2">
                <div>
                  <dt className="font-medium text-slate-500">Category</dt>
                  <dd className="mt-0.5 text-slate-900">
                    {result.category ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-500">Company</dt>
                  <dd className="mt-0.5 text-slate-900">
                    {result.company ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-500">Role</dt>
                  <dd className="mt-0.5 text-slate-900">{result.role ?? "—"}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-500">Email</dt>
                  <dd className="mt-0.5 text-slate-900">
                    {result.email ? (
                      <a
                        href={`mailto:${result.email}`}
                        className="text-indigo-600 underline decoration-indigo-300 underline-offset-2 hover:text-indigo-500"
                      >
                        {result.email}
                      </a>
                    ) : (
                      <span className="text-slate-500">Not found</span>
                    )}
                  </dd>
                </div>
              </dl>
              <div>
                <h3 className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Reasoning
                </h3>
                <p className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-50 px-3 py-2 text-slate-800">
                  {result.reasoning ?? "—"}
                </p>
              </div>

              {result.generated_email ? (
                <div className="space-y-0">
                  <GeneratedOutreachEmail body={result.generated_email} />
                  {canSendEmail ? (
                    <SendGeneratedEmail
                      recipientEmail={result.email!}
                      emailContent={result.generated_email}
                      subject={buildOutreachSubject(result)}
                    />
                  ) : null}
                </div>
              ) : null}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
