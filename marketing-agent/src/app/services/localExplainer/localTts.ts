import type { TimedWord } from "./captionSync";

const TTS_PATH = "/local-tts-api";

export type LocalSpeechResult = {
  blob: Blob;
  words: TimedWord[];
};

export function isLocalTtsAvailable(): boolean {
  return typeof window !== "undefined";
}

export async function synthesizeLocalSpeech(
  text: string,
  options?: { includeTimings?: boolean }
): Promise<LocalSpeechResult | Blob> {
  const trimmed = text.trim();
  if (!trimmed) throw new Error("Script is empty");

  const includeTimings = options?.includeTimings ?? false;

  const response = await fetch(TTS_PATH, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: trimmed, includeTimings }),
  });

  if (!response.ok) {
    let detail = `TTS failed (${response.status})`;
    try {
      const json = (await response.json()) as { error?: string };
      if (json.error) detail = json.error;
    } catch {
      /* binary or empty */
    }
    throw new Error(
      `${detail}. Run "npm run dev" so the free Edge TTS proxy is active.`
    );
  }

  if (includeTimings) {
    const payload = (await response.json()) as {
      audioBase64?: string;
      words?: TimedWord[];
    };
    if (!payload.audioBase64) throw new Error("TTS returned no audio");
    const binary = atob(payload.audioBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const blob = new Blob([bytes], { type: "audio/mpeg" });
    return { blob, words: payload.words ?? [] };
  }

  const blob = await response.blob();
  if (!blob.size) throw new Error("TTS returned empty audio");
  return blob;
}

export function createAudioPreviewUrl(blob: Blob): string {
  return URL.createObjectURL(blob);
}
