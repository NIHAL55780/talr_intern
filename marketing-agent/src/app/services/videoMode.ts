export type VideoMode = "local" | "wavespeed";

export function getVideoMode(): VideoMode {
  const env = import.meta.env.VITE_VIDEO_MODE?.trim().toLowerCase();
  if (env === "wavespeed") return "wavespeed";
  return "local";
}

export function isLocalVideoMode(): boolean {
  return getVideoMode() === "local";
}

export function isWaveSpeedVideoMode(): boolean {
  return getVideoMode() === "wavespeed";
}
