export type ExplainerScene = {
  id: number;
  label: string;
  text: string;
  wordCount: number;
  /** Stock photo search query for this scene */
  imageQuery?: string;
};

const SCENE_LABELS = [
  "The challenge",
  "Why it breaks",
  "The insight",
  "How Talr helps",
  "Next step",
];

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function chunkSentences(sentences: string[], targetCount: number): string[] {
  if (sentences.length <= targetCount) return sentences;

  const groups: string[] = [];
  const perGroup = Math.ceil(sentences.length / targetCount);

  for (let i = 0; i < sentences.length; i += perGroup) {
    groups.push(sentences.slice(i, i + perGroup).join(" ").trim());
  }

  return groups.filter(Boolean);
}

/** Split a voiceover script into 3–5 motion-graphic scenes. */
export function parseScriptToScenes(script: string): ExplainerScene[] {
  const cleaned = script.replace(/\r\n/g, "\n").trim();
  if (!cleaned) return [];

  let chunks: string[] = [];

  const paragraphs = cleaned.split(/\n\n+/).map((p) => p.replace(/\n/g, " ").trim()).filter(Boolean);
  if (paragraphs.length >= 2 && paragraphs.length <= 6) {
    chunks = paragraphs;
  } else {
    const sentences =
      cleaned.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g)?.map((s) => s.trim()) ?? [cleaned];
    const targetCount = Math.min(5, Math.max(3, Math.ceil(sentences.length / 2)));
    chunks = chunkSentences(sentences, targetCount);
  }

  if (chunks.length > 5) {
    chunks = chunkSentences(chunks, 5);
  }

  return chunks.map((text, index) => ({
    id: index,
    label: SCENE_LABELS[index] ?? `Scene ${index + 1}`,
    text,
    wordCount: countWords(text),
  }));
}

export type SceneTiming = {
  scene: ExplainerScene;
  start: number;
  end: number;
};

export function buildSceneTimings(
  scenes: ExplainerScene[],
  totalDurationSec: number
): SceneTiming[] {
  const totalWords = scenes.reduce((sum, s) => sum + s.wordCount, 0) || 1;
  const rawDurations = scenes.map((scene) => {
    const share = scene.wordCount / totalWords;
    return Math.max(1.2, totalDurationSec * share);
  });
  const rawTotal = rawDurations.reduce((a, b) => a + b, 0);
  const scale = totalDurationSec / rawTotal;

  let cursor = 0;
  return scenes.map((scene, index) => {
    const duration = rawDurations[index] * scale;
    const start = cursor;
    const end = cursor + duration;
    cursor = end;
    return { scene, start, end };
  });
}

export function findSceneAtTime(timings: SceneTiming[], elapsedSec: number): SceneTiming {
  const match =
    timings.find((t) => elapsedSec >= t.start && elapsedSec < t.end) ??
    timings[timings.length - 1];
  return match;
}
