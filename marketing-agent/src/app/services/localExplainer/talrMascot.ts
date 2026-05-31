import type { TimedWord } from "./captionSync";
import { processMascotTransparency } from "./imagePrepare";
import {
  drawFaceOverlay,
  drawMascotSceneAction,
  getSpeechLevel,
  MASCOT_LAYOUT,
} from "./mascotActions";
import mascotUrl from "../../../assets/talr-mascot.png";

export type MascotDrawOptions = {
  scale?: number;
  elapsedSec: number;
  sceneIndex: number;
  sceneProgress: number;
  words: TimedWord[];
  elapsedSecForSpeech: number;
  transitionBoost?: number;
};

let mascotBitmap: HTMLCanvasElement | null = null;
let mascotLoadPromise: Promise<HTMLCanvasElement> | null = null;

export function preloadTalrMascot(): Promise<HTMLCanvasElement> {
  if (mascotBitmap) return Promise.resolve(mascotBitmap);
  if (mascotLoadPromise) return mascotLoadPromise;

  mascotLoadPromise = new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      mascotBitmap = processMascotTransparency(img);
      resolve(mascotBitmap);
    };
    img.onerror = () => reject(new Error("Failed to load Talr mascot image"));
    img.src = mascotUrl;
  });

  return mascotLoadPromise;
}

function springOvershoot(t: number): number {
  if (t >= 1) return 1;
  const c4 = (2 * Math.PI) / 3;
  return t === 0 ? 0 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
}

function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  squash: number
) {
  ctx.save();
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.ellipse(cx, cy + 95 * scale, 48 * scale * squash, 12 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function sceneMotion(sceneIndex: number, elapsedSec: number, scale: number) {
  const mod = sceneIndex % 5;
  switch (mod) {
    case 0:
      return { dx: Math.sin(elapsedSec * 3.5) * 6 * scale, dy: Math.sin(elapsedSec * 4) * 8 * scale, rot: -0.04 };
    case 1:
      return { dx: Math.sin(elapsedSec * 9) * 5 * scale, dy: Math.cos(elapsedSec * 7) * 6 * scale, rot: 0.07 };
    case 2:
      return { dx: Math.cos(elapsedSec * 2.5) * 5 * scale, dy: Math.sin(elapsedSec * 3) * 5 * scale, rot: 0.03 };
    case 3:
      return { dx: Math.sin(elapsedSec * 5) * 4 * scale, dy: Math.sin(elapsedSec * 6) * 4 * scale, rot: -0.03 };
    default:
      return { dx: Math.sin(elapsedSec * 5.5) * 10 * scale, dy: -Math.abs(Math.sin(elapsedSec * 5)) * 14 * scale, rot: 0.05 };
  }
}

/**
 * Draw Talr mascot with transparent background, scene actions, and face animation.
 */
export function drawTalrMascot(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  options: MascotDrawOptions
) {
  if (!mascotBitmap) return;

  const scale = options.scale ?? MASCOT_LAYOUT.scale;
  const speech = getSpeechLevel(options.words, options.elapsedSecForSpeech);
  const boost = options.transitionBoost ?? 0;
  const sceneIndex = options.sceneIndex;
  const motion = sceneMotion(sceneIndex, options.elapsedSec, scale);

  const enter = springOvershoot(Math.min(1, options.sceneProgress * 1.15));
  const bob = Math.sin(options.elapsedSec * 4) * 6 * scale;
  const jump = boost * Math.sin(boost * Math.PI) * 14 * scale;

  const drawX = cx + motion.dx;
  const drawY = cy + bob + jump + motion.dy + (1 - enter) * 40 * scale;

  const aspect = mascotBitmap.width / mascotBitmap.height;
  const height = 220 * scale * (0.75 + enter * 0.25);
  const width = height * aspect;

  drawGroundShadow(ctx, drawX, drawY, scale, 1 + speech * 0.1);

  drawMascotSceneAction(
    {
      ctx,
      cx: drawX,
      cy: drawY,
      scale,
      height,
      sceneIndex,
      elapsedSec: options.elapsedSec,
      speech,
    },
    "props"
  );

  ctx.save();
  ctx.translate(drawX, drawY);
  ctx.rotate(motion.rot + Math.sin(options.elapsedSec * 2) * 0.02);
  const squash = 1 + speech * 0.03;
  ctx.scale(1 / squash, squash);
  ctx.drawImage(mascotBitmap, -width / 2, -height * 0.52, width, height);
  ctx.restore();

  drawMascotSceneAction(
    {
      ctx,
      cx: drawX,
      cy: drawY,
      scale,
      height,
      sceneIndex,
      elapsedSec: options.elapsedSec,
      speech,
    },
    "arms"
  );

  drawFaceOverlay(ctx, drawX, drawY, scale, height, options.elapsedSec, speech);
}

export function drawMascotGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  elapsedSec: number,
  scale = 1
) {
  const pulse = 0.88 + Math.sin(elapsedSec * 3.5) * 0.12;
  ctx.save();
  ctx.globalAlpha = 0.18;
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 100 * scale * pulse);
  g.addColorStop(0, "#22d3ee");
  g.addColorStop(0.45, "#6366f1");
  g.addColorStop(1, "transparent");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, 100 * scale * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawMascotOrbit(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  elapsedSec: number,
  intensity: number
) {
  if (intensity < 0.2) return;
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const a = elapsedSec * (2.2 + i * 0.35) + i * 1.25;
    const r = 62 + i * 10;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r * 0.45;
    ctx.globalAlpha = intensity * 0.35;
    ctx.fillStyle = i % 2 === 0 ? "#67e8f9" : "#c4b5fd";
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export { MASCOT_LAYOUT };
