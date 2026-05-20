import type { AnalyzeResult } from "./types";

/** Short subject line for outreach (used by Send Email). */
export function buildOutreachSubject(result: AnalyzeResult): string {
  const role = result.role?.trim();
  const company = result.company?.trim();
  if (role && company) return `Interest in ${role} at ${company}`;
  if (role) return `Interest in ${role} opportunity`;
  if (company) return `Interest in opportunities at ${company}`;
  return "Interest in your open role";
}
