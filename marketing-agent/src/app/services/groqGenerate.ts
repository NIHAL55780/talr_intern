import type { ContentBundle } from "../data/contentMockData";
import {
  AUDIENCE_LABELS,
  FEATURE_LABELS,
  FEATURE_VALUE_PROPS,
  getContentBundle,
} from "../data/contentMockData";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "llama-3.3-70b-versatile";

export type GenerateContentInput = {
  feature: string;
  audience: string;
  goal: string;
  sourceIdea: string;
  platform: string;
  tone: string;
  postingContext?: string;
  /** From discover card — how this topic ties to Talr */
  whyUseful?: string;
};

export function isGroqConfigured(): boolean {
  return Boolean(import.meta.env.VITE_GROQ_API_KEY?.trim());
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function parseContentBundle(raw: unknown): ContentBundle | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;
  const hooks = data.hooks as Record<string, unknown> | undefined;
  const remix = data.remix as Record<string, unknown> | undefined;
  if (!hooks || !remix) return null;

  const carousel = remix.carousel;
  if (!Array.isArray(carousel) || carousel.length < 3) return null;

  const slides = carousel.map((slide, index) => {
    if (!slide || typeof slide !== "object") return null;
    const s = slide as Record<string, unknown>;
    const title = typeof s.title === "string" ? s.title : "";
    if (!title) return null;
    return {
      number: typeof s.number === "number" ? s.number : index + 1,
      title,
      subtitle: typeof s.subtitle === "string" ? s.subtitle : undefined,
      content: typeof s.content === "string" ? s.content : undefined,
    };
  });
  if (slides.some((s) => s === null)) return null;

  const hashtags = remix.hashtags as Record<string, unknown> | undefined;
  if (
    !hashtags ||
    typeof hashtags.linkedin !== "string" ||
    typeof hashtags.tiktok !== "string"
  ) {
    return null;
  }

  if (
    !isStringArray(hooks.contrarian) ||
    !isStringArray(hooks.story) ||
    !isStringArray(hooks.data) ||
    !isStringArray(hooks.tiktok) ||
    typeof remix.linkedinPost !== "string" ||
    typeof remix.tiktokScript !== "string" ||
    !isStringArray(remix.comments)
  ) {
    return null;
  }

  return {
    hooks: {
      contrarian: hooks.contrarian.slice(0, 4),
      story: hooks.story.slice(0, 4),
      data: hooks.data.slice(0, 4),
      tiktok: hooks.tiktok.slice(0, 4),
    },
    remix: {
      linkedinPost: remix.linkedinPost,
      carousel: slides as ContentBundle["remix"]["carousel"],
      tiktokScript: remix.tiktokScript,
      comments: remix.comments.slice(0, 6),
      hashtags: {
        linkedin: hashtags.linkedin,
        tiktok: hashtags.tiktok,
      },
    },
  };
}

function extractJsonObject(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error("Model did not return valid JSON");
  }
}

function buildPrompt(input: GenerateContentInput): string {
  const featureLabel = FEATURE_LABELS[input.feature] ?? input.feature;
  const audienceLabel = AUDIENCE_LABELS[input.audience] ?? input.audience;
  const platformLabel = input.platform === "tiktok" ? "TikTok" : "LinkedIn";
  const featureValue =
    FEATURE_VALUE_PROPS[input.feature] ??
    "Talr (talr.ai) is a hiring platform that helps companies and talent hire smarter with AI-driven workflows.";

  return `You are a B2B marketing copywriter for Talr (talr.ai), an HR tech / hiring platform.

Your job: turn the topic below into content that clearly shows WHY Talr matters — not generic hiring advice.

Generate marketing content as a single JSON object matching this exact schema:
{
  "hooks": {
    "contrarian": string[] (3-4 items, first-line hooks only),
    "story": string[] (3-4),
    "data": string[] (3-4),
    "tiktok": string[] (3-4, short punchy lines for video)
  },
  "remix": {
    "linkedinPost": string (full LinkedIn post, 5–8 short paragraphs, ~180–260 words total; use line breaks between paragraphs),
    "carousel": [
      { "number": 1, "title": string, "subtitle"?: string, "content"?: string }
    ] (exactly 5 slides),
    "tiktokScript": string (single-speaker spoken monologue only — see TikTok rules below),
    "comments": string[] (4-6 engagement-style comments),
    "hashtags": { "linkedin": string, "tiktok": string }
  }
}

Talr product context (use accurately — do not invent other products):
- Feature in focus: ${featureLabel}
- What Talr offers: ${featureValue}

Campaign context:
- Target audience: ${audienceLabel}
- Marketing goal: ${input.goal || "Grow awareness and interest in Talr"}
- Source idea / topic: ${input.sourceIdea}
${input.whyUseful ? `- Why this topic fits Talr: ${input.whyUseful}` : ""}
- Primary platform: ${platformLabel}
- Tone: ${input.tone}
${input.postingContext ? `- Publishing context: ${input.postingContext}` : ""}

Content requirements (Talr-first — problem → why usual tools fail → how Talr ${featureLabel} solves it):
1. Every hook must tee up a hiring pain that Talr ${featureLabel} directly addresses. Mention Talr or the feature in at least half the hooks.
2. LinkedIn post (remix.linkedinPost):
   - 5–8 short paragraphs, ~180–260 words total.
   - Required flow: (a) ${audienceLabel} pain, (b) why job boards/ATS/spreadsheets fail here, (c) what Talr ${featureLabel} does specifically — use this product detail: "${featureValue}", (d) outcome for ${audienceLabel}, (e) close with talr.ai.
   - Say "Talr" and "${featureLabel}" at least twice each. One paragraph must explain how Talr works, not just that matching/hiring is hard.
   - If you remove every mention of Talr and the post still works for any HR tool, rewrite it.
3. Carousel (remix.carousel, exactly 5 slides):
   - Slide 1 = ${audienceLabel} problem; slides 2–3 = insight (why volume/noise/old workflows fail); slide 4 title MUST start with "Talr" and describe ${featureLabel} solving the problem (use subtitle/content for mechanism); slide 5 = Talr.ai CTA.
4. TikTok script (remix.tiktokScript — voiceover for animated explainer video, NOT on-camera):
   - Narrator voice addressing ${audienceLabel}; first-person or direct "you" is fine.
   - No dialogue between characters, no "Scene 1/2" labels, no stage directions.
   - Target 45–60 seconds (~90–130 words). Structure: hook → pain → how Talr ${featureLabel} solves it (name Talr twice) → talr.ai.
   - Write spoken voiceover lines word-for-word for TTS (ElevenLabs) over motion graphics.
5. Comments (remix.comments): 4–6 items; at least 2 must mention Talr or ask how Talr ${featureLabel} works.
6. Hashtags: include #Talr or Talr-relevant tags where natural.
7. Do NOT write posts that could apply to LinkedIn, Greenhouse, or any ATS with a name swap — the solution lens must be Talr ${featureLabel} only.
8. Do not invent fake customer names, case studies, or statistics.
9. Hooks must be opening lines only (one sentence each), not full posts.
10. If publishing context says repost or new platform, use a fresh angle while still centering Talr value.
11. Return ONLY valid JSON, no markdown fences or commentary.`;
}

export async function generateContentWithGroq(
  input: GenerateContentInput
): Promise<ContentBundle> {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY?.trim();
  if (!apiKey) {
    return getContentBundle(input.feature, input.audience);
  }

  const model = import.meta.env.VITE_GROQ_MODEL?.trim() || DEFAULT_MODEL;

  const response = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.5,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You write product marketing for Talr (talr.ai) only. Every remix field must follow: audience pain → why usual hiring tools fail → how Talr [feature] solves it → talr.ai. Never publish generic HR advice. Name Talr and the specific feature in linkedinPost, carousel slide 4, and tiktokScript. tiktokScript is a voiceover for animated explainers (TTS), not an on-camera monologue. Output only valid JSON.",
        },
        { role: "user", content: buildPrompt(input) },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(errText || `Groq API error (${response.status})`);
  }

  const payload = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = payload.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty response from Groq");

  const parsed = parseContentBundle(extractJsonObject(content));
  if (!parsed) throw new Error("Groq response did not match expected content shape");

  return parsed;
}
