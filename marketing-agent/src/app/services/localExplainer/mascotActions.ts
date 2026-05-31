import type { TimedWord } from "./captionSync";

type ActionCtx = {
  ctx: CanvasRenderingContext2D;
  cx: number;
  cy: number;
  scale: number;
  height: number;
  sceneIndex: number;
  elapsedSec: number;
  speech: number;
};

function drawArm(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  scale: number
) {
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 10 * scale;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function drawGlove(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2 * scale;
  ctx.beginPath();
  ctx.ellipse(0, 0, 16 * scale, 14 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawPropDocuments(ctx: CanvasRenderingContext2D, cx: number, cy: number, t: number, scale: number) {
  for (let i = 0; i < 3; i++) {
    const float = Math.sin(t * 3 + i * 1.2) * 8 * scale;
    const x = cx - 95 * scale + i * 18 * scale;
    const y = cy - 70 * scale + float - i * 8 * scale;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.2 + i * 0.15 + Math.sin(t * 2 + i) * 0.08);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.strokeStyle = "#a5b4fc";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-22 * scale, -28 * scale, 44 * scale, 56 * scale, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#c7d2fe";
    ctx.fillRect(-14 * scale, -16 * scale, 28 * scale, 4 * scale);
    ctx.fillRect(-14 * scale, -6 * scale, 22 * scale, 4 * scale);
    ctx.restore();
  }
}

function drawPropWarning(ctx: CanvasRenderingContext2D, cx: number, cy: number, t: number, scale: number) {
  const bounce = Math.sin(t * 6) * 5 * scale;
  ctx.save();
  ctx.translate(cx - 80 * scale, cy - 90 * scale + bounce);
  ctx.fillStyle = "rgba(251,191,36,0.9)";
  ctx.beginPath();
  ctx.moveTo(0, -24 * scale);
  ctx.lineTo(22 * scale, 20 * scale);
  ctx.lineTo(-22 * scale, 20 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#451a03";
  ctx.font = `bold ${28 * scale}px system-ui`;
  ctx.textAlign = "center";
  ctx.fillText("!", 0, 10 * scale);
  ctx.restore();
}

function drawPropChart(ctx: CanvasRenderingContext2D, cx: number, cy: number, t: number, scale: number) {
  const x = cx - 88 * scale;
  const y = cy - 55 * scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(15,23,42,0.75)";
  ctx.strokeStyle = "#818cf8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-38 * scale, -30 * scale, 76 * scale, 60 * scale, 8);
  ctx.fill();
  ctx.stroke();
  const bars = [0.4, 0.65, 0.5, 0.85];
  bars.forEach((h, i) => {
    const grow = Math.min(1, (Math.sin(t * 2 + i) + 1) * 0.5);
    const bh = h * 36 * scale * (0.6 + grow * 0.4);
    ctx.fillStyle = i % 2 ? "#67e8f9" : "#a78bfa";
    ctx.fillRect(-28 * scale + i * 16 * scale, 22 * scale - bh, 10 * scale, bh);
  });
  ctx.restore();
}

function drawPropLaptop(ctx: CanvasRenderingContext2D, cx: number, cy: number, t: number, scale: number) {
  const x = cx - 75 * scale;
  const y = cy + 20 * scale;
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 8) * 2 * scale);
  ctx.fillStyle = "#334155";
  ctx.beginPath();
  ctx.roundRect(-42 * scale, -8 * scale, 84 * scale, 52 * scale, 6);
  ctx.fill();
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(-36 * scale, -4 * scale, 72 * scale, 40 * scale);
  ctx.fillStyle = "#22d3ee";
  ctx.globalAlpha = 0.35 + Math.sin(t * 12) * 0.15;
  ctx.fillRect(-30 * scale, 2 * scale, 20 * scale, 3 * scale);
  ctx.fillRect(-30 * scale, 10 * scale, 40 * scale, 3 * scale);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#64748b";
  ctx.beginPath();
  ctx.roundRect(-48 * scale, 44 * scale, 96 * scale, 8 * scale, 3);
  ctx.fill();
  ctx.restore();
}

function drawPropRocket(ctx: CanvasRenderingContext2D, cx: number, cy: number, t: number, scale: number) {
  const rise = (Math.sin(t * 4) * 0.5 + 0.5) * 12 * scale;
  ctx.save();
  ctx.translate(cx - 70 * scale, cy - 110 * scale - rise);
  ctx.rotate(-0.35);
  ctx.fillStyle = "#f472b6";
  ctx.beginPath();
  ctx.moveTo(0, -20 * scale);
  ctx.lineTo(12 * scale, 16 * scale);
  ctx.lineTo(-12 * scale, 16 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#fde047";
  ctx.beginPath();
  ctx.moveTo(-8 * scale, 16 * scale);
  ctx.lineTo(0, 28 * scale);
  ctx.lineTo(8 * scale, 16 * scale);
  ctx.fill();
  ctx.restore();
}

function actionIntro(a: ActionCtx, layer: "props" | "arms") {
  const { ctx, cx, cy, scale, height, elapsedSec: t } = a;
  if (layer === "props") {
    drawPropDocuments(ctx, cx, cy, t, scale);
    return;
  }
  const wave = Math.sin(t * 5) * 0.5;
  const ax = cx + 38 * scale;
  const ay = cy - height * 0.08;
  drawArm(ctx, ax, ay, ax + 40 * scale, ay - 55 * scale * (0.7 + wave * 0.3), scale);
  drawGlove(ctx, ax + 40 * scale, ay - 55 * scale * (0.7 + wave * 0.3), scale, -0.6 + wave * 0.4);
}

function actionProblem(a: ActionCtx, layer: "props" | "arms") {
  const { ctx, cx, cy, scale, height, elapsedSec: t } = a;
  if (layer === "props") {
    drawPropWarning(ctx, cx, cy, t, scale);
    return;
  }
  const shake = Math.sin(t * 10) * 4 * scale;
  const lx = cx - 35 * scale;
  const ly = cy - height * 0.05 + shake;
  drawArm(ctx, lx, ly, lx - 30 * scale, ly - 45 * scale, scale);
  drawGlove(ctx, lx - 30 * scale, ly - 45 * scale, scale, 0.5);
  drawArm(ctx, cx + 30 * scale, cy - height * 0.02, cx + 28 * scale, cy + 35 * scale, scale);
  drawGlove(ctx, cx + 28 * scale, cy + 35 * scale, scale, 0);
}

function actionInsight(a: ActionCtx, layer: "props" | "arms") {
  const { ctx, cx, cy, scale, height, elapsedSec: t } = a;
  if (layer === "props") {
    drawPropChart(ctx, cx, cy, t, scale);
    return;
  }
  const px = cx - 55 * scale;
  const py = cy - height * 0.12;
  const pointX = px - 70 * scale;
  const pointY = py - 20 * scale + Math.sin(t * 3) * 4 * scale;
  drawArm(ctx, px, py, pointX, pointY, scale);
  drawGlove(ctx, pointX, pointY, scale, -0.3);
  ctx.save();
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = "#fde047";
  ctx.beginPath();
  ctx.arc(pointX - 8 * scale, pointY, 5 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function actionDemo(a: ActionCtx, layer: "props" | "arms") {
  const { ctx, cx, cy, scale, height, elapsedSec: t } = a;
  if (layer === "props") {
    drawPropLaptop(ctx, cx, cy, t, scale);
    return;
  }
  const type = Math.sin(t * 14);
  const lx = cx - 20 * scale;
  const ly = cy + height * 0.08;
  drawArm(ctx, lx, ly, lx - 22 * scale + type * 4 * scale, ly + 18 * scale, scale);
  drawGlove(ctx, lx - 22 * scale + type * 4 * scale, ly + 18 * scale, scale, 0.2);
  drawArm(ctx, cx + 18 * scale, ly, cx + 20 * scale - type * 4 * scale, ly + 20 * scale, scale);
  drawGlove(ctx, cx + 20 * scale - type * 4 * scale, ly + 20 * scale, scale, -0.2);
}

function actionCta(a: ActionCtx, layer: "props" | "arms") {
  const { ctx, cx, cy, scale, height, elapsedSec: t } = a;
  if (layer === "props") {
    drawPropRocket(ctx, cx, cy, t, scale);
    return;
  }
  const lift = Math.abs(Math.sin(t * 5)) * 18 * scale;
  const armSpread = Math.sin(t * 4) * 0.15;
  drawArm(ctx, cx - 25 * scale, cy - height * 0.1, cx - 55 * scale, cy - height * 0.35 - lift, scale);
  drawGlove(ctx, cx - 55 * scale, cy - height * 0.35 - lift, scale, armSpread - 0.8);
  drawArm(ctx, cx + 25 * scale, cy - height * 0.1, cx + 55 * scale, cy - height * 0.35 - lift, scale);
  drawGlove(ctx, cx + 55 * scale, cy - height * 0.35 - lift, scale, 0.8 - armSpread);
}

export function drawMascotSceneAction(input: ActionCtx, layer: "props" | "arms") {
  switch (input.sceneIndex % 5) {
    case 0:
      actionIntro(input, layer);
      break;
    case 1:
      actionProblem(input, layer);
      break;
    case 2:
      actionInsight(input, layer);
      break;
    case 3:
      actionDemo(input, layer);
      break;
    default:
      actionCta(input, layer);
  }
}

export function drawFaceOverlay(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  height: number,
  elapsedSec: number,
  speech: number
) {
  if (speech < 0.35) return;

  const faceY = cy - height * 0.32;
  const open = speech * (0.4 + Math.abs(Math.sin(elapsedSec * 20)) * 0.6);

  ctx.save();
  ctx.fillStyle = "#1e1b4b";
  ctx.beginPath();
  ctx.ellipse(cx, faceY + 22 * scale, 14 * scale * (0.8 + open * 0.4), 6 * scale + open * 10 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fb7185";
  ctx.beginPath();
  ctx.ellipse(cx, faceY + 24 * scale, 10 * scale, 4 * scale + open * 6 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function getSpeechLevel(words: TimedWord[], elapsedSec: number): number {
  const active = words.find((w) => elapsedSec >= w.start && elapsedSec < w.end);
  if (active) return 0.9 + Math.sin(elapsedSec * 28) * 0.1;
  return 0.12;
}

/** Bottom-right anchor — keeps mascot clear of left-side headline text. */
export const MASCOT_LAYOUT = {
  anchorX: 598,
  anchorY: 940,
  scale: 0.72,
  headlineX: 48,
  headlineMaxWidth: 420,
  headlineY: 860,
};
