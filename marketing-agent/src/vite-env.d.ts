/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GROQ_API_KEY?: string;
  readonly VITE_GROQ_MODEL?: string;
  readonly VITE_TAVUS_API_KEY?: string;
  readonly VITE_TAVUS_REPLICA_ID?: string;
  readonly VITE_TAVUS_API_BASE?: string;
  readonly VITE_WAVESPEED_API_KEY?: string;
  readonly VITE_WAVESPEED_API_BASE?: string;
  readonly VITE_ELEVENLABS_API_KEY?: string;
  readonly VITE_ELEVENLABS_VOICE_ID?: string;
  readonly VITE_ELEVENLABS_API_BASE?: string;
  /** local (free, default) | wavespeed (paid Wan API) */
  readonly VITE_VIDEO_MODE?: string;
  /** Optional — free Pexels API for topic-specific stock photos per scene */
  readonly VITE_PEXELS_API_KEY?: string;
  /** curated | pexels — stock photo source */
  readonly VITE_STOCK_MODE?: string;
  /** auto (try FFmpeg first) | ffmpeg | canvas — local video render path */
  readonly VITE_VIDEO_RENDER?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
