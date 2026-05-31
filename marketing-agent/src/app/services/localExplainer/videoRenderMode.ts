export type VideoRenderMode = "canvas" | "ffmpeg" | "auto";

export function getVideoRenderMode(): VideoRenderMode {
  const env = import.meta.env.VITE_VIDEO_RENDER?.trim().toLowerCase();
  if (env === "ffmpeg") return "ffmpeg";
  if (env === "canvas") return "canvas";
  return "auto";
}

export function preferFfmpegRender(): boolean {
  const mode = getVideoRenderMode();
  return mode === "ffmpeg" || mode === "auto";
}

export function isFfmpegOnlyMode(): boolean {
  return getVideoRenderMode() === "ffmpeg";
}
