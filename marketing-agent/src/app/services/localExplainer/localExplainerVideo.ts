import { parseScriptToScenes } from "./sceneParser";
import {
  findSceneAtTime,
  resolveSceneTimings,
  type TimedWord,
} from "./captionSync";
import {
  drawExplainerFrame,
  drawOutroFrame,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
} from "./canvasRenderer";
import { synthesizeLocalSpeech, type LocalSpeechResult } from "./localTts";
import { planSceneVisuals } from "./sceneVisualPlan";
import { renderVideoWithFfmpeg } from "./ffmpegVideo";
import { isFfmpegOnlyMode, preferFfmpegRender } from "./videoRenderMode";

import { loadSceneImages, type SceneImageMap, isPexelsSearchEnabled } from "./stockImages";

export type LocalExplainerResult = {
  videoUrl: string;
  blob: Blob;
  hadAudio: boolean;
  sceneCount: number;
  format: "mp4" | "webm";
};

const OUTRO_SEC = 0.9;
const POLL_MS = 80;

function pickRecorderMimeType(): string {
  const candidates = [
    "video/webm;codecs=vp8,opus",
    "video/webm;codecs=vp9,opus",
    "video/webm",
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "video/webm";
}

function requestVideoFrame(track: MediaStreamTrack) {
  const withFrame = track as MediaStreamTrack & { requestFrame?: () => void };
  withFrame.requestFrame?.();
}

async function decodeAudioDuration(blob: Blob): Promise<number> {
  const arrayBuffer = await blob.arrayBuffer();
  const audioCtx = new AudioContext();
  try {
    const buffer = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
    return buffer.duration;
  } finally {
    await audioCtx.close();
  }
}

function resolvePlaybackDuration(
  decodedDuration: number,
  audioEl: HTMLAudioElement,
  words: TimedWord[]
): number {
  const lastWordEnd = words.length ? words[words.length - 1].end : 0;
  return Math.max(decodedDuration, audioEl.duration || 0, lastWordEnd + 0.15);
}

function activeCaptionIndex(words: TimedWord[], elapsedSec: number): number {
  const idx = words.findIndex((w) => elapsedSec >= w.start && elapsedSec < w.end);
  return idx >= 0 ? idx : -1;
}

async function renderVideoWithAudio(
  scenes: ReturnType<typeof parseScriptToScenes>,
  audioBlob: Blob,
  words: TimedWord[],
  sceneImages: SceneImageMap,
  options?: { audience?: string; showCaptions?: boolean }
): Promise<Blob> {
  const audioUrl = URL.createObjectURL(audioBlob);
  const decodedDuration = await decodeAudioDuration(audioBlob);

  const canvas = document.createElement("canvas");
  canvas.width = VIDEO_WIDTH;
  canvas.height = VIDEO_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported in this browser");

  const videoStream = canvas.captureStream(0);
  const videoTrack = videoStream.getVideoTracks()[0];
  const audioCtx = new AudioContext();
  await audioCtx.resume();

  const audioEl = document.createElement("audio");
  audioEl.src = audioUrl;
  audioEl.preload = "auto";

  await new Promise<void>((resolve, reject) => {
    audioEl.onloadedmetadata = () => resolve();
    audioEl.onerror = () => reject(new Error("Failed to load voiceover audio"));
  });

  const playbackDuration = resolvePlaybackDuration(decodedDuration, audioEl, words);
  const timings = resolveSceneTimings(scenes, words, playbackDuration);

  const source = audioCtx.createMediaElementSource(audioEl);
  const dest = audioCtx.createMediaStreamDestination();
  source.connect(dest);

  const combined = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);

  const mimeType = pickRecorderMimeType();
  const recorder = new MediaRecorder(combined, {
    mimeType,
    videoBitsPerSecond: 1_200_000,
    audioBitsPerSecond: 128_000,
  });
  const chunks: Blob[] = [];

  return new Promise<Blob>((resolve, reject) => {
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };

    recorder.onerror = () => {
      URL.revokeObjectURL(audioUrl);
      audioCtx.close().catch(() => undefined);
      reject(new Error("Recording failed"));
    };

    recorder.onstop = () => {
      URL.revokeObjectURL(audioUrl);
      audioCtx.close().catch(() => undefined);
      resolve(new Blob(chunks, { type: mimeType }));
    };

    let intervalId = 0;
    let outroStartedAt = 0;
    let audioEnded = false;
    let lastSceneIndex = -1;
    let lastCaptionIndex = -2;
    let outroPainted = false;

    const showCaptions = options?.showCaptions ?? false;

    const paintExplainer = (elapsedSec: number) => {
      drawExplainerFrame(ctx, {
        scenes,
        timings,
        elapsedSec,
        words,
        totalDuration: playbackDuration,
        audience: options?.audience,
        sceneImages,
        showCaptions,
        discreteProgress: true,
      });
      requestVideoFrame(videoTrack);
    };

    const paintOutro = () => {
      drawOutroFrame(ctx, {
        elapsedSec: playbackDuration,
        outroProgress: 1,
        words,
        totalDuration: playbackDuration,
        audience: options?.audience,
      });
      requestVideoFrame(videoTrack);
    };

    const tick = () => {
      if (audioEnded) {
        if (!outroPainted) {
          paintOutro();
          outroPainted = true;
          outroStartedAt = performance.now();
        } else if (performance.now() - outroStartedAt >= OUTRO_SEC * 1000) {
          window.clearInterval(intervalId);
          if (recorder.state === "recording") recorder.stop();
        }
        return;
      }

      const elapsed = Math.min(Math.max(0, audioEl.currentTime), playbackDuration);
      const timing = findSceneAtTime(timings, elapsed);
      const sceneIndex = Math.max(0, timings.indexOf(timing));

      let needsPaint = sceneIndex !== lastSceneIndex;

      if (showCaptions) {
        const captionIdx = activeCaptionIndex(words, elapsed);
        if (captionIdx !== lastCaptionIndex) {
          needsPaint = true;
          lastCaptionIndex = captionIdx;
        }
      }

      if (needsPaint) {
        lastSceneIndex = sceneIndex;
        paintExplainer(elapsed);
      }
    };

    recorder.start(250);

    paintExplainer(0);

    audioEl
      .play()
      .then(() => {
        intervalId = window.setInterval(tick, POLL_MS);
        audioEl.onended = () => {
          audioEnded = true;
        };
      })
      .catch((err) => {
        window.clearInterval(intervalId);
        reject(err);
      });

    const watchdog = window.setTimeout(() => {
      if (recorder.state === "recording") {
        window.clearInterval(intervalId);
        recorder.stop();
      }
    }, (playbackDuration + OUTRO_SEC + 5) * 1000);

    recorder.addEventListener(
      "stop",
      () => {
        window.clearTimeout(watchdog);
        window.clearInterval(intervalId);
      },
      { once: true }
    );
  });
}

function isSpeechWithTimings(
  result: LocalSpeechResult | Blob
): result is LocalSpeechResult {
  return typeof result === "object" && result !== null && "blob" in result;
}

export async function generateLocalExplainerVideo(
  script: string,
  options?: { audience?: string; showCaptions?: boolean; onStatus?: (message: string) => void }
): Promise<LocalExplainerResult> {
  const onStatus = options?.onStatus;
  const trimmed = script.trim();
  if (!trimmed) throw new Error("Script is empty");

  onStatus?.("Parsing script into scenes…");
  const baseScenes = parseScriptToScenes(trimmed);
  if (!baseScenes.length) throw new Error("Could not parse script into scenes");

  onStatus?.("Planning scene visuals (Groq)…");
  const scenes = await planSceneVisuals(baseScenes, options?.audience);

  onStatus?.(
    isPexelsSearchEnabled()
      ? "Fetching dynamic stock photos (Pexels)…"
      : "Loading stock photos (curated fallback — add VITE_PEXELS_API_KEY)…"
  );
  const sceneImages = await loadSceneImages(scenes);

  onStatus?.("Generating voiceover…");
  const speechResult = await synthesizeLocalSpeech(trimmed, { includeTimings: true });
  if (!isSpeechWithTimings(speechResult)) {
    throw new Error("TTS did not return timing metadata");
  }

  const decodedDuration = await decodeAudioDuration(speechResult.blob);
  const lastWordEnd = speechResult.words.length
    ? speechResult.words[speechResult.words.length - 1].end
    : 0;
  const playbackDuration = Math.max(decodedDuration, lastWordEnd + 0.15);
  const timings = resolveSceneTimings(scenes, speechResult.words, playbackDuration);

  const renderOpts = {
    audience: options?.audience,
    showCaptions: options?.showCaptions ?? false,
  };

  let videoBlob: Blob;
  let format: "mp4" | "webm" = "webm";

  if (preferFfmpegRender()) {
    onStatus?.("Rendering MP4 with FFmpeg (smooth crossfade)…");
    try {
      videoBlob = await renderVideoWithFfmpeg({
        scenes,
        timings,
        audioBlob: speechResult.blob,
        sceneImages,
        words: speechResult.words,
        totalDuration: playbackDuration,
        ...renderOpts,
      });
      format = "mp4";
    } catch (err) {
      if (isFfmpegOnlyMode()) throw err;
      console.warn("FFmpeg render failed, falling back to browser recorder:", err);
      onStatus?.("FFmpeg unavailable — recording in browser…");
      videoBlob = await renderVideoWithAudio(
        scenes,
        speechResult.blob,
        speechResult.words,
        sceneImages,
        renderOpts
      );
    }
  } else {
    onStatus?.("Recording video…");
    videoBlob = await renderVideoWithAudio(
      scenes,
      speechResult.blob,
      speechResult.words,
      sceneImages,
      renderOpts
    );
  }

  const videoUrl = URL.createObjectURL(videoBlob);

  return {
    videoUrl,
    blob: videoBlob,
    hadAudio: true,
    sceneCount: scenes.length,
    format,
  };
}
