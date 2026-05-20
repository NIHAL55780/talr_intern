/** Matches FastAPI `AnalyzeResponse` from Groq-backed analysis. */
export type AnalyzeResult = {
  category: string | null;
  company: string | null;
  role: string | null;
  email: string | null;
  reasoning: string | null;
  generated_email: string | null;
};

/** Response from POST /send-email */
export type SendEmailResponse = {
  success: boolean;
};
