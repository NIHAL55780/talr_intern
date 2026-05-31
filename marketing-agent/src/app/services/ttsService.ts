import { formatWaveSpeedError } from "./waveSpeedErrors";

const ELEVENLABS_PUBLIC_BASE = "https://api.elevenlabs.io";
const WAVESPEED_PUBLIC_BASE = "https://api.wavespeed.ai/api/v3";

/** Default voice — Rachel (ElevenLabs) */
const DEFAULT_ELEVENLABS_VOICE_ID = "21m00Tcm4TlvDq8ikWAM";
/** Default voice — MiniMax on WaveSpeed (see docs) */
const DEFAULT_WAVESPEED_VOICE_ID = "Friendly_Person";

export type SpeechResult = {
  blob: Blob;
  /** Set when audio is already on WaveSpeed CDN — skip re-upload for Wan */
  hostedAudioUrl?: string;
  provider: "wavespeed" | "elevenlabs";
};

function getElevenLabsBase(): string {
  const custom = import.meta.env.VITE_ELEVENLABS_API_BASE?.trim();
  if (custom) return custom.replace(/\/$/, "");
  return import.meta.env.DEV ? "/elevenlabs-api" : ELEVENLABS_PUBLIC_BASE;
}

function getWaveSpeedBase(): string {
  const custom = import.meta.env.VITE_WAVESPEED_API_BASE?.trim();
  if (custom) return custom.replace(/\/$/, "");
  return import.meta.env.DEV ? "/wavespeed-api/api/v3" : WAVESPEED_PUBLIC_BASE;
}

function getElevenLabsKey(): string | undefined {
  return import.meta.env.VITE_ELEVENLABS_API_KEY?.trim();
}

function getWaveSpeedKey(): string | undefined {
  return import.meta.env.VITE_WAVESPEED_API_KEY?.trim();
}

function getElevenLabsVoiceId(): string {
  return import.meta.env.VITE_ELEVENLABS_VOICE_ID?.trim() || DEFAULT_ELEVENLABS_VOICE_ID;
}

function getWaveSpeedVoiceId(): string {
  return (
    import.meta.env.VITE_WAVESPEED_TTS_VOICE_ID?.trim() || DEFAULT_WAVESPEED_VOICE_ID
  );
}

export function isElevenLabsConfigured(): boolean {
  return Boolean(getElevenLabsKey());
}

export function isWaveSpeedTtsConfigured(): boolean {
  return Boolean(getWaveSpeedKey());
}

/** TTS available via WaveSpeed (preferred) or ElevenLabs */
export function isTtsConfigured(): boolean {
  return isWaveSpeedTtsConfigured() || isElevenLabsConfigured();
}

/** Strip scene labels; cap length for ~60s voiceover. */
export function prepareScriptForTts(raw: string): string {
  const cleaned = raw
    .replace(/\[.*?\]/g, " ")
    .replace(/^Scene\s+\d+:[^\n]*/gim, "")
    .replace(/^VO:\s*/gim, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length <= 150) return words.join(" ");
  return words.slice(0, 150).join(" ");
}

function parseElevenLabsError(status: number, errText: string): string {
  try {
    const json = JSON.parse(errText) as {
      detail?: { message?: string; status?: string };
    };
    const msg = json.detail?.message;
    if (json.detail?.status === "detected_unusual_activity") {
      return (
        "ElevenLabs free tier blocked this account (unusual activity). " +
        "Use WaveSpeed TTS instead — ensure VITE_WAVESPEED_API_KEY is set — or upgrade ElevenLabs."
      );
    }
    if (msg) return msg;
  } catch {
    /* use fallback */
  }
  return errText || `ElevenLabs TTS error (${status})`;
}

type WaveSpeedSubmitResponse = {
  data?: {
    status?: string;
    outputs?: string[];
    error?: string;
  };
};

async function generateSpeechWithWaveSpeed(text: string): Promise<SpeechResult> {
  const apiKey = getWaveSpeedKey();
  if (!apiKey) throw new Error("Missing VITE_WAVESPEED_API_KEY in .env");

  const response = await fetch(`${getWaveSpeedBase()}/minimax/speech-2.8-turbo`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      text,
      voice_id: getWaveSpeedVoiceId(),
      format: "mp3",
      enable_sync_mode: true,
      english_normalization: true,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(formatWaveSpeedError(response.status, errText));
  }

  const payload = (await response.json()) as WaveSpeedSubmitResponse;
  const status = payload.data?.status;
  if (status === "failed") {
    throw new Error(payload.data?.error || "WaveSpeed TTS failed");
  }

  const audioUrl = payload.data?.outputs?.[0];
  if (!audioUrl) throw new Error("WaveSpeed TTS did not return audio URL");

  const audioRes = await fetch(audioUrl);
  if (!audioRes.ok) throw new Error("Failed to download TTS audio from WaveSpeed");

  const blob = await audioRes.blob();
  return { blob, hostedAudioUrl: audioUrl, provider: "wavespeed" };
}

async function generateSpeechWithElevenLabs(text: string): Promise<SpeechResult> {
  const apiKey = getElevenLabsKey();
  if (!apiKey) throw new Error("Missing VITE_ELEVENLABS_API_KEY in .env");

  const voiceId = getElevenLabsVoiceId();
  const response = await fetch(
    `${getElevenLabsBase()}/v1/text-to-speech/${encodeURIComponent(voiceId)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "xi-api-key": apiKey,
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_turbo_v2_5",
        voice_settings: {
          stability: 0.45,
          similarity_boost: 0.75,
        },
      }),
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(parseElevenLabsError(response.status, errText));
  }

  const blob = await response.blob();
  return { blob, provider: "elevenlabs" };
}

/**
 * Generate voiceover for the script.
 * Prefers WaveSpeed MiniMax TTS when VITE_WAVESPEED_API_KEY is set (same key as video).
 * Falls back to ElevenLabs only if WaveSpeed key is missing.
 */
export async function generateSpeechFromScript(script: string): Promise<SpeechResult> {
  const text = prepareScriptForTts(script);
  if (!text.trim()) throw new Error("Script is empty");

  const preferElevenLabs =
    import.meta.env.VITE_TTS_PROVIDER?.trim().toLowerCase() === "elevenlabs";

  if (preferElevenLabs && isElevenLabsConfigured()) {
    return generateSpeechWithElevenLabs(text);
  }

  if (isWaveSpeedTtsConfigured()) {
    return generateSpeechWithWaveSpeed(text);
  }

  if (isElevenLabsConfigured()) {
    return generateSpeechWithElevenLabs(text);
  }

  throw new Error(
    "No TTS configured — add VITE_WAVESPEED_API_KEY (recommended) or VITE_ELEVENLABS_API_KEY"
  );
}

export function createAudioPreviewUrl(blob: Blob): string {
  if (!(blob instanceof Blob) || blob.size === 0) {
    throw new Error("Invalid audio blob for preview");
  }
  return URL.createObjectURL(blob);
}
