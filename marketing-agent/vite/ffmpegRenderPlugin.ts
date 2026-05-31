import { spawn } from "child_process";
import fs from "fs/promises";
import type { Connect, Plugin } from "vite";
import os from "os";
import path from "path";

const FADE_SEC = 0.45;
const FPS = 30;

type ScenePayload = {
  id: number;
  duration: number;
  imageBase64: string;
};

type RenderBody = {
  scenes?: ScenePayload[];
  audioBase64?: string;
  width?: number;
  height?: number;
};

function readJsonBody(req: Connect.IncomingMessage): Promise<RenderBody> {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}"));
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn("ffmpeg", args, { stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    proc.stderr?.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    proc.on("error", (err) => {
      reject(new Error(`FFmpeg not found — install from https://ffmpeg.org and add to PATH. (${err.message})`));
    });
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(stderr.slice(-800) || `FFmpeg exited with code ${code}`));
    });
  });
}

function buildFilter(scenes: ScenePayload[], width: number, height: number): string {
  const scale = `scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},setsar=1,fps=${FPS},format=yuv420p`;

  if (scenes.length === 1) {
    return `[0:v]${scale}[vout]`;
  }

  const parts: string[] = [];
  for (let i = 0; i < scenes.length; i++) {
    parts.push(`[${i}:v]${scale}[v${i}]`);
  }

  let cumDuration = scenes[0].duration;
  let prev = "v0";

  for (let i = 1; i < scenes.length; i++) {
    const offset = Math.max(0.1, cumDuration - FADE_SEC);
    const out = i === scenes.length - 1 ? "vout" : `vx${i}`;
    parts.push(`[${prev}][v${i}]xfade=transition=fade:duration=${FADE_SEC}:offset=${offset.toFixed(3)}[${out}]`);
    cumDuration += scenes[i].duration - FADE_SEC;
    prev = out;
  }

  return parts.join(";");
}

async function renderWithFfmpeg(body: RenderBody): Promise<Buffer> {
  const scenes = body.scenes ?? [];
  if (!scenes.length) throw new Error("No scenes provided");
  if (!body.audioBase64) throw new Error("No audio provided");

  const width = body.width ?? 720;
  const height = body.height ?? 1280;
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "talr-ffmpeg-"));
  const outPath = path.join(tmpDir, "output.mp4");
  const audioPath = path.join(tmpDir, "voice.mp3");

  try {
    await fs.writeFile(audioPath, Buffer.from(body.audioBase64, "base64"));

    const inputArgs: string[] = [];
    for (let i = 0; i < scenes.length; i++) {
      const scene = scenes[i];
      const imgPath = path.join(tmpDir, `scene-${i}.jpg`);
      await fs.writeFile(imgPath, Buffer.from(scene.imageBase64, "base64"));
      const dur = Math.max(0.5, scene.duration);
      inputArgs.push("-loop", "1", "-t", dur.toFixed(3), "-i", imgPath);
    }
    inputArgs.push("-i", audioPath);

    const filter = buildFilter(scenes, width, height);
    const audioInputIndex = scenes.length;

    await runFfmpeg([
      "-y",
      ...inputArgs,
      "-filter_complex",
      filter,
      "-map",
      "[vout]",
      "-map",
      `${audioInputIndex}:a`,
      "-c:v",
      "libx264",
      "-preset",
      "fast",
      "-crf",
      "20",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-movflags",
      "+faststart",
      "-shortest",
      outPath,
    ]);

    return await fs.readFile(outPath);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => undefined);
  }
}

function createFfmpegMiddleware(): Connect.NextHandleFunction {
  return (req, res) => {
    if (req.method !== "POST") {
      res.statusCode = 405;
      res.setHeader("Allow", "POST");
      res.end("Method not allowed");
      return;
    }

    readJsonBody(req)
      .then(async (body) => {
        const mp4 = await renderWithFfmpeg(body);
        res.statusCode = 200;
        res.setHeader("Content-Type", "application/json");
        res.setHeader("Cache-Control", "no-store");
        res.end(JSON.stringify({ videoBase64: mp4.toString("base64"), mimeType: "video/mp4" }));
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : "FFmpeg render failed";
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: message }));
      });
  };
}

export function ffmpegRenderPlugin(): Plugin {
  const middleware = createFfmpegMiddleware();

  return {
    name: "ffmpeg-render",
    configureServer(server) {
      server.middlewares.use("/local-ffmpeg-api", middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use("/local-ffmpeg-api", middleware);
    },
  };
}
