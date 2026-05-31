const TAVUS_PUBLIC_BASE = "https://tavusapi.com";

export type TavusVideoStatus = "queued" | "generating" | "ready" | "failed" | string;

export type TavusVideoRecord = {
  video_id: string;
  status: TavusVideoStatus;
  download_url?: string;
  hosted_url?: string;
  stream_url?: string;
};

function getApiBase(): string {
  const custom = import.meta.env.VITE_TAVUS_API_BASE?.trim();
  if (custom) return custom.replace(/\/$/, "");
  return import.meta.env.DEV ? "/tavus-api" : TAVUS_PUBLIC_BASE;
}

function getApiKey(): string | undefined {
  return import.meta.env.VITE_TAVUS_API_KEY?.trim();
}

export function isTavusConfigured(): boolean {
  return Boolean(getApiKey());
}

async function tavusFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error("Missing VITE_TAVUS_API_KEY in .env");

  const response = await fetch(`${getApiBase()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Tavus API error (${response.status})`);
  }

  return response.json() as Promise<T>;
}

/** Clean script for single-speaker Tavus TTS (strip scenes, cap length). */
export function prepareScriptForTavus(raw: string): string {
  const cleaned = raw
    .replace(/\[.*?\]/g, " ")
    .replace(/^Scene\s+\d+:[^\n]*/gim, "")
    .replace(/^VO:\s*/gim, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length <= 130) return words.join(" ");
  return words.slice(0, 130).join(" ");
}

type ReplicaListResponse = {
  data?: { replica_id?: string; replica_name?: string; status?: string }[];
};

export async function resolveReplicaId(): Promise<string> {
  const fromEnv = import.meta.env.VITE_TAVUS_REPLICA_ID?.trim();
  if (fromEnv) return fromEnv;

  const list = await tavusFetch<ReplicaListResponse>("/v2/replicas");
  const replicas = list.data ?? [];
  const ready =
    replicas.find((r) => r.status === "completed") ??
    replicas.find((r) => r.replica_id);
  if (ready?.replica_id) return ready.replica_id;

  throw new Error(
    "Add VITE_TAVUS_REPLICA_ID to .env (find it in the Tavus Developer Portal → Replicas)."
  );
}

type CreateVideoResponse = {
  video_id?: string;
  id?: string;
  status?: string;
};

export async function createTavusVideo(script: string): Promise<string> {
  const replicaId = await resolveReplicaId();
  const body = await tavusFetch<CreateVideoResponse>("/v2/videos", {
    method: "POST",
    body: JSON.stringify({
      replica_id: replicaId,
      script: prepareScriptForTavus(script),
    }),
  });

  const videoId = body.video_id ?? body.id;
  if (!videoId) throw new Error("Tavus did not return a video_id");
  return videoId;
}

function normalizeVideo(payload: Record<string, unknown>): TavusVideoRecord {
  const videoId =
    (payload.video_id as string) ??
    (payload.id as string) ??
    "";
  const status = (payload.status as string) ?? "generating";
  const download_url =
    (payload.download_url as string) ??
    (payload.video_url as string) ??
    undefined;
  const hosted_url = (payload.hosted_url as string) ?? undefined;
  const stream_url = (payload.stream_url as string) ?? undefined;

  return {
    video_id: videoId,
    status,
    download_url,
    hosted_url,
    stream_url,
  };
}

export async function getTavusVideo(videoId: string): Promise<TavusVideoRecord> {
  const payload = await tavusFetch<Record<string, unknown>>(
    `/v2/videos/${encodeURIComponent(videoId)}`
  );
  return normalizeVideo(payload);
}

export function getPlayableVideoUrl(video: TavusVideoRecord): string | undefined {
  return video.download_url ?? video.hosted_url ?? video.stream_url;
}

const POLL_MS = 5000;
const MAX_POLLS = 72;

export async function pollTavusVideoUntilReady(
  videoId: string,
  onStatus?: (status: TavusVideoStatus) => void
): Promise<TavusVideoRecord> {
  for (let i = 0; i < MAX_POLLS; i++) {
    const video = await getTavusVideo(videoId);
    onStatus?.(video.status);

    if (video.status === "ready" && getPlayableVideoUrl(video)) {
      return video;
    }
    if (video.status === "failed" || video.status === "error") {
      throw new Error("Tavus video generation failed");
    }

    await new Promise((r) => setTimeout(r, POLL_MS));
  }
  throw new Error("Timed out waiting for Tavus video (try again in the portal)");
}

export async function generateTavusVideoFromScript(
  script: string,
  onStatus?: (message: string) => void
): Promise<TavusVideoRecord> {
  onStatus?.("Starting Tavus render…");
  const videoId = await createTavusVideo(script);
  onStatus?.("Rendering video (this can take a few minutes)…");
  return pollTavusVideoUntilReady(videoId, (status) => {
    onStatus?.(`Status: ${status}`);
  });
}
