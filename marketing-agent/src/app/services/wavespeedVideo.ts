import { generateSpeechFromScript, isTtsConfigured } from "./ttsService";
import { formatWaveSpeedError } from "./waveSpeedErrors";

const WAVESPEED_PUBLIC_BASE = "https://api.wavespeed.ai/api/v3";

export type WaveSpeedTaskStatus =
  | "created"
  | "processing"
  | "completed"
  | "failed"
  | string;

export type WaveSpeedVideoResult = {
  taskId: string;
  status: WaveSpeedTaskStatus;
  videoUrl?: string;
  hadAudio: boolean;
};

function getApiBase(): string {
  const custom = import.meta.env.VITE_WAVESPEED_API_BASE?.trim();
  if (custom) return custom.replace(/\/$/, "");
  return import.meta.env.DEV ? "/wavespeed-api/api/v3" : WAVESPEED_PUBLIC_BASE;
}

function getApiKey(): string | undefined {
  return import.meta.env.VITE_WAVESPEED_API_KEY?.trim();
}

export function isWaveSpeedConfigured(): boolean {
  return Boolean(getApiKey());
}

async function waveSpeedFetch<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("Missing VITE_WAVESPEED_API_KEY in .env");

  const response = await fetch(`${getApiBase()}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(formatWaveSpeedError(response.status, text));
  }

  const json = (await response.json()) as T & { code?: number; message?: string };
  if (typeof json.code === "number" && json.code >= 400 && json.message) {
    throw new Error(formatWaveSpeedError(json.code, JSON.stringify(json)));
  }
  return json as T;
}

type UploadResponse = {
  code?: number;
  message?: string;
  data?: { url?: string };
};

export async function uploadAudioBlob(
  blob: Blob,
  filename = "voiceover.mp3"
): Promise<string> {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("Missing VITE_WAVESPEED_API_KEY in .env");

  const form = new FormData();
  form.append("file", blob, filename);

  const response = await fetch(`${getApiBase()}/media/upload/binary`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(formatWaveSpeedError(response.status, text));
  }

  const payload = (await response.json()) as UploadResponse;
  const url = payload.data?.url;
  if (!url) throw new Error("WaveSpeed upload did not return a URL");
  return url;
}

/** Visual prompt for Talr animated explainers — no human faces. */
export function buildWanVisualPrompt(script: string, audience?: string): string {
  const theme = script
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 280);

  const audienceLine = audience
    ? `Target viewer: ${audience}. `
    : "";

  return (
    `${audienceLine}Animated motion graphics explainer for Talr (talr.ai), a B2B hiring SaaS. ` +
    `No human faces, no photorealistic people, no talking head. ` +
    `Clean indigo and purple UI, abstract dashboards, job posts vs candidate matching metaphor, ` +
    `floating text cards, smooth corporate motion graphics, modern SaaS ad style. ` +
    `Multi-shot story: hiring pain, insight, Talr solution. Theme: ${theme}`
  );
}

type SubmitResponse = {
  code?: number;
  message?: string;
  data?: {
    id?: string;
    status?: string;
    outputs?: string[];
  };
};

export type WanVideoOptions = {
  prompt: string;
  audioUrl?: string;
  duration?: number;
  size?: string;
  shotType?: "single" | "multi";
  enablePromptExpansion?: boolean;
};

export async function submitWanTextToVideo(
  options: WanVideoOptions
): Promise<string> {
  const body: Record<string, unknown> = {
    prompt: options.prompt,
    size: options.size ?? "720*1280",
    duration: options.duration ?? 5,
    shot_type: options.shotType ?? "multi",
    enable_prompt_expansion: options.enablePromptExpansion ?? true,
    seed: -1,
  };

  if (options.audioUrl) {
    body.audio = options.audioUrl;
  }

  const payload = await waveSpeedFetch<SubmitResponse>(
    "/alibaba/wan-2.6/text-to-video",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }
  );

  const taskId = payload.data?.id;
  if (!taskId) throw new Error("WaveSpeed did not return a task id");
  return taskId;
}

const POLL_MS = 5000;
const MAX_POLLS = 60;

export async function pollWaveSpeedUntilReady(
  taskId: string,
  onStatus?: (status: WaveSpeedTaskStatus) => void
): Promise<WaveSpeedVideoResult> {
  for (let i = 0; i < MAX_POLLS; i++) {
    const payload = await waveSpeedFetch<SubmitResponse>(
      `/predictions/${encodeURIComponent(taskId)}/result`
    );

    const status = payload.data?.status ?? "processing";
    onStatus?.(status);

    if (status === "completed") {
      const videoUrl = payload.data?.outputs?.[0];
      if (!videoUrl) throw new Error("WaveSpeed completed but no video URL");
      return { taskId, status, videoUrl, hadAudio: false };
    }

    if (status === "failed") {
      const errMsg =
        (payload.data as { error?: string } | undefined)?.error ||
        "WaveSpeed video failed";
      throw new Error(errMsg);
    }

    await new Promise((r) => setTimeout(r, POLL_MS));
  }

  throw new Error("Timed out waiting for WaveSpeed video");
}

export async function generateAnimatedExplainerVideo(
  script: string,
  options?: { audience?: string; onStatus?: (message: string) => void }
): Promise<WaveSpeedVideoResult> {
  const onStatus = options?.onStatus;
  let audioUrl: string | undefined;
  let hadAudio = false;

  if (isWaveSpeedConfigured() || isTtsConfigured()) {
    try {
      onStatus?.("Generating voiceover (WaveSpeed TTS)…");
      const speech = await generateSpeechFromScript(script);
      audioUrl = speech.hostedAudioUrl ?? (await uploadAudioBlob(speech.blob));
      hadAudio = true;
    } catch (err) {
      const message = err instanceof Error ? err.message : "TTS failed";
      onStatus?.(`TTS failed — generating silent video. ${message.slice(0, 80)}`);
    }
  } else {
    onStatus?.("No TTS configured — generating silent visual only…");
  }

  const visualPrompt = buildWanVisualPrompt(script, options?.audience);
  onStatus?.("Submitting Wan animated video…");

  const taskId = await submitWanTextToVideo({
    prompt: visualPrompt,
    audioUrl,
    shotType: "multi",
    size: "720*1280",
    duration: 5,
    enablePromptExpansion: true,
  });

  onStatus?.("Rendering video (usually 1–3 min)…");

  const result = await pollWaveSpeedUntilReady(taskId, (status) => {
    onStatus?.(`Status: ${status}`);
  });

  return { ...result, hadAudio };
}
