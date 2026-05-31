import type { ExplainerScene } from "./sceneParser";
import { isGroqConfigured } from "../groqGenerate";
import { NO_PEOPLE_SUFFIX, sanitizeImageQuery } from "./stockImages";

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

const DEFAULT_QUERIES = [
  "paperwork desk flat lay overhead",
  "application forms stack minimal",
  "analytics dashboard data visualization",
  "software interface laptop screen",
  "digital network nodes abstract technology",
];

const STOP_WORDS = new Set([
  "talr",
  "their",
  "about",
  "which",
  "would",
  "could",
  "should",
  "with",
  "from",
  "that",
  "this",
  "your",
  "have",
  "been",
  "into",
  "through",
  "today",
  "discover",
  "feature",
  "works",
]);

function keywordsFromSceneText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 4 && !STOP_WORDS.has(w))
    .slice(0, 3)
    .join(" ");
}

function localImageQuery(scene: ExplainerScene): string {
  const base = DEFAULT_QUERIES[scene.id % DEFAULT_QUERIES.length];
  const keywords = keywordsFromSceneText(scene.text);
  return sanitizeImageQuery(keywords ? `${base} ${keywords}` : base);
}

export function attachLocalImageQueries(scenes: ExplainerScene[]): ExplainerScene[] {
  return scenes.map((scene) => ({
    ...scene,
    imageQuery: localImageQuery(scene),
  }));
}

async function planWithGroq(
  scenes: ExplainerScene[],
  audience?: string
): Promise<ExplainerScene[] | null> {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY?.trim();
  if (!apiKey) return null;

  const model = import.meta.env.VITE_GROQ_MODEL?.trim() || "llama-3.3-70b-versatile";
  const sceneList = scenes
    .map((s) => `Scene ${s.id} (${s.label}): "${s.text.slice(0, 120)}"`)
    .join("\n");

  const response = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.35,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Pick unique Pexels stock photo search queries for each scene of a B2B hiring SaaS explainer video. STRICT: NO humans, NO faces, NO hands, NO meetings, NO interviews, NO handshakes, NO office workers. Only: abstract tech, empty desks, laptop screens, dashboards, data viz, code, digital networks, minimal still life. Each query must be different, 4-8 words, and end with 'no people'. JSON only.",
        },
        {
          role: "user",
          content: `Audience (never depict as people): ${audience ?? "hiring managers"}\n\n${sceneList}\n\nReturn {"scenes":[{"id":0,"imageQuery":"..."}]}`,
        },
      ],
    }),
  });

  if (!response.ok) return null;

  const payload = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = payload.choices?.[0]?.message?.content;
  if (!content) return null;

  try {
    const parsed = JSON.parse(content) as {
      scenes?: { id?: number; imageQuery?: string }[];
    };
    if (!parsed.scenes?.length) return null;

    const queryById = new Map(
      parsed.scenes
        .filter((s) => typeof s.id === "number" && s.imageQuery)
        .map((s) => [s.id as number, sanitizeImageQuery(s.imageQuery as string)])
    );

    return scenes.map((scene) => ({
      ...scene,
      imageQuery: queryById.get(scene.id) ?? localImageQuery(scene),
    }));
  } catch {
    return null;
  }
}

export async function planSceneVisuals(
  scenes: ExplainerScene[],
  audience?: string
): Promise<ExplainerScene[]> {
  if (isGroqConfigured()) {
    const planned = await planWithGroq(scenes, audience);
    if (planned) return planned;
  }
  return attachLocalImageQueries(scenes);
}

export { NO_PEOPLE_SUFFIX };
