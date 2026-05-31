import type { ExplainerScene, SceneTiming } from "./sceneParser";
import {
  drawExplainerFrame,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
} from "./canvasRenderer";
import type { TimedWord } from "./captionSync";
import type { SceneImageMap } from "./stockImages";

const FFMPEG_API = "/local-ffmpeg-api";

export type FfmpegRenderInput = {
  scenes: ExplainerScene[];
  timings: SceneTiming[];
  audioBlob: Blob;
  sceneImages: SceneImageMap;
  words: TimedWord[];
  totalDuration: number;
  audience?: string;
  showCaptions?: boolean;
};

function canvasToJpegBase64(canvas: HTMLCanvasElement, quality = 0.92): string {
  const dataUrl = canvas.toDataURL("image/jpeg", quality);
  return dataUrl.split(",")[1] ?? "";
}

function composeSceneFrames(input: FfmpegRenderInput): { id: number; duration: number; imageBase64: string }[] {
  const canvas = document.createElement("canvas");
  canvas.width = VIDEO_WIDTH;
  canvas.height = VIDEO_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  return input.timings.map((timing) => {
    const elapsed = timing.start + Math.min(0.15, (timing.end - timing.start) * 0.05);
    drawExplainerFrame(ctx, {
      scenes: input.scenes,
      timings: input.timings,
      elapsedSec: elapsed,
      words: input.words,
      totalDuration: input.totalDuration,
      audience: input.audience,
      sceneImages: input.sceneImages,
      showCaptions: input.showCaptions ?? false,
      discreteProgress: true,
    });

    return {
      id: timing.scene.id,
      duration: Math.max(0.5, timing.end - timing.start),
      imageBase64: canvasToJpegBase64(canvas),
    };
  });
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new Error("Failed to encode audio"));
        return;
      }
      resolve(result.split(",")[1] ?? "");
    };
    reader.onerror = () => reject(new Error("Failed to read audio blob"));
    reader.readAsDataURL(blob);
  });
}

export async function renderVideoWithFfmpeg(input: FfmpegRenderInput): Promise<Blob> {
  const scenePayloads = composeSceneFrames(input);
  const audioBase64 = await blobToBase64(input.audioBlob);

  const response = await fetch(FFMPEG_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      scenes: scenePayloads,
      audioBase64,
      width: VIDEO_WIDTH,
      height: VIDEO_HEIGHT,
    }),
  });

  if (!response.ok) {
    let detail = `FFmpeg render failed (${response.status})`;
    try {
      const json = (await response.json()) as { error?: string };
      if (json.error) detail = json.error;
    } catch {
      /* ignore */
    }
    throw new Error(`${detail}. Install FFmpeg and run npm run dev.`);
  }

  const payload = (await response.json()) as { videoBase64?: string; mimeType?: string };
  if (!payload.videoBase64) throw new Error("FFmpeg returned empty video");

  const binary = atob(payload.videoBase64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

  return new Blob([bytes], { type: payload.mimeType ?? "video/mp4" });
}
