import type { TimedWord } from "./captionSync";
import { getKaraokeWindow, findSceneAtTime } from "./captionSync";
import type { ExplainerScene } from "./sceneParser";
import type { SceneImageMap } from "./stockImages";

export const VIDEO_WIDTH = 720;
export const VIDEO_HEIGHT = 1280;
export const VIDEO_FPS = 15;

const HEADLINE_X = 48;
const HEADLINE_MAX_WIDTH = VIDEO_WIDTH - 96;
const HEADLINE_Y = VIDEO_HEIGHT - 320;

type Particle = { x: number; y: number; r: number; speed: number; angle: number };

function createParticles(count: number): Particle[] {
  return Array.from({ length: count }, () => ({
    x: Math.random() * VIDEO_WIDTH,
    y: Math.random() * VIDEO_HEIGHT,
    r: 1.5 + Math.random() * 3,
    speed: 0.15 + Math.random() * 0.45,
    angle: Math.random() * Math.PI * 2,
  }));
}

const PARTICLES = createParticles(24);

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawAnimatedBackground(ctx: CanvasRenderingContext2D, elapsedSec: number) {
  const shift = Math.sin(elapsedSec * 0.35) * 0.08;
  const gradient = ctx.createLinearGradient(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
  gradient.addColorStop(0, `hsl(${248 + shift * 20}, 58%, 16%)`);
  gradient.addColorStop(0.5, `hsl(${258 + shift * 15}, 52%, 22%)`);
  gradient.addColorStop(1, `hsl(${270 + shift * 10}, 48%, 28%)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

  ctx.strokeStyle = "rgba(167,139,250,0.08)";
  ctx.lineWidth = 1;
  const gridOffset = (elapsedSec * 42) % 40;
  for (let x = -gridOffset; x < VIDEO_WIDTH; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, VIDEO_HEIGHT);
    ctx.stroke();
  }
  for (let y = -gridOffset; y < VIDEO_HEIGHT; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIDEO_WIDTH, y);
    ctx.stroke();
  }

  for (const p of PARTICLES) {
    p.x += Math.cos(p.angle) * p.speed * 1.8;
    p.y += Math.sin(p.angle) * p.speed * 1.8;
    if (p.x < -10) p.x = VIDEO_WIDTH + 10;
    if (p.x > VIDEO_WIDTH + 10) p.x = -10;
    if (p.y < -10) p.y = VIDEO_HEIGHT + 10;
    if (p.y > VIDEO_HEIGHT + 10) p.y = -10;

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(196,181,253,${0.15 + Math.sin(elapsedSec * 2 + p.x * 0.01) * 0.1})`;
    ctx.fill();
  }

  const orbPulse = 0.85 + Math.sin(elapsedSec * 1.8) * 0.15;
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = "#a78bfa";
  ctx.beginPath();
  ctx.arc(VIDEO_WIDTH * 0.88, VIDEO_HEIGHT * 0.1, 160 * orbPulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(VIDEO_WIDTH * 0.08, VIDEO_HEIGHT * 0.82, 120 * orbPulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawBrand(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.font = "bold 40px system-ui, sans-serif";
  ctx.fillText("Talr", 48, 72);

  ctx.fillStyle = "rgba(199,210,254,0.9)";
  ctx.font = "500 20px system-ui, sans-serif";
  ctx.fillText("talr.ai", 48, 102);
}

function drawAnimatedBars(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  progress: number,
  elapsedSec: number
) {
  const heights = [0.35, 0.55, 0.75, 0.5, 0.9, 0.65];
  const barW = 22;
  const gap = 12;
  const totalW = heights.length * barW + (heights.length - 1) * gap;
  let x = cx - totalW / 2;

  heights.forEach((h, i) => {
    const anim = easeOutCubic(Math.min(1, progress * 1.2 - i * 0.08));
    const wave = Math.sin(elapsedSec * 4 + i) * 0.06;
    const barH = (h + wave) * 120 * anim;
    ctx.fillStyle = i % 2 === 0 ? "#c4b5fd" : "#818cf8";
    ctx.beginPath();
    ctx.roundRect(x, cy + 60 - barH, barW, barH, 6);
    ctx.fill();
    x += barW + gap;
  });
}

function drawFloatingCards(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  progress: number,
  elapsedSec: number
) {
  const cards = [
    { dx: -90, dy: -20, w: 130, h: 72, delay: 0 },
    { dx: 30, dy: -50, w: 120, h: 68, delay: 0.12 },
    { dx: -20, dy: 40, w: 140, h: 76, delay: 0.22 },
  ];

  cards.forEach((card, i) => {
    const t = easeOutCubic(Math.min(1, Math.max(0, (progress - card.delay) / 0.5)));
    const floatY = Math.sin(elapsedSec * 2.5 + i) * 6;
    const x = cx + card.dx * t - card.w / 2;
    const y = cy + card.dy * t + floatY - card.h / 2;

    ctx.fillStyle = `rgba(255,255,255,${0.08 + t * 0.06})`;
    ctx.strokeStyle = `rgba(196,181,253,${0.35 + t * 0.35})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, card.w, card.h, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = `rgba(237,233,254,${0.5 + t * 0.5})`;
    ctx.fillRect(x + 16, y + 18, card.w - 32, 10);
    ctx.fillRect(x + 16, y + 38, card.w * 0.55, 10);
  });
}

function drawWarningPulse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  progress: number,
  elapsedSec: number
) {
  const shake = Math.sin(elapsedSec * 12) * 3 * (1 - progress * 0.5);
  ctx.save();
  ctx.translate(cx + shake, cy);

  const pulse = 1 + Math.sin(elapsedSec * 5) * 0.06;
  ctx.scale(pulse * (0.7 + progress * 0.3), pulse * (0.7 + progress * 0.3));

  ctx.fillStyle = "rgba(251,191,36,0.2)";
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -70);
  ctx.lineTo(62, 55);
  ctx.lineTo(-62, 55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#fef3c7";
  ctx.font = "bold 52px system-ui";
  ctx.textAlign = "center";
  ctx.fillText("!", 0, 22);
  ctx.restore();
}

function drawInsightRings(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  progress: number,
  elapsedSec: number
) {
  for (let i = 0; i < 3; i++) {
    const rot = elapsedSec * (0.8 + i * 0.3) + i * 1.2;
    const radius = (50 + i * 28) * (0.5 + progress * 0.5);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.strokeStyle = `rgba(167,139,250,${0.25 + i * 0.15})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 1.35);
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = "rgba(167,139,250,0.35)";
  ctx.strokeStyle = "#ddd6fe";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 46 * (0.6 + progress * 0.4), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#f5f3ff";
  ctx.font = "bold 34px system-ui";
  ctx.textAlign = "center";
  ctx.fillText("AI", cx, cy + 12);
}

function drawDashboard(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  progress: number,
  elapsedSec: number
) {
  const w = 220;
  const h = 140;
  const x = cx - w / 2;
  const y = cy - h / 2;

  ctx.fillStyle = "rgba(15,23,42,0.55)";
  ctx.strokeStyle = "rgba(196,181,253,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();

  drawAnimatedBars(ctx, cx, cy + 10, progress, elapsedSec);

  const scanY = y + ((elapsedSec * 80) % h);
  ctx.fillStyle = "rgba(167,139,250,0.12)";
  ctx.fillRect(x, scanY, w, 4);
}

function drawCtaButton(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  progress: number,
  elapsedSec: number
) {
  const bounce = Math.sin(elapsedSec * 4) * 4;
  const scale = 0.75 + progress * 0.25;
  const w = 200 * scale;
  const h = 58 * scale;
  const x = cx - w / 2;
  const y = cy - h / 2 + bounce;

  ctx.shadowColor = "rgba(129,140,248,0.55)";
  ctx.shadowBlur = 18 * scale;
  ctx.fillStyle = "#6366f1";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 28);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = "#fff";
  ctx.font = `600 ${22 * scale}px system-ui`;
  ctx.textAlign = "center";
  ctx.fillText("Try Talr →", cx, cy + 8 + bounce);

  const arrowX = cx + w * 0.32;
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(arrowX, cy + bounce);
  ctx.lineTo(arrowX + 14, cy + bounce);
  ctx.stroke();
}

function drawSceneVisual(
  ctx: CanvasRenderingContext2D,
  sceneIndex: number,
  cx: number,
  cy: number,
  sceneProgress: number,
  elapsedSec: number,
  scale = 1
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  switch (sceneIndex % 5) {
    case 0:
      drawFloatingCards(ctx, 0, 0, sceneProgress, elapsedSec);
      break;
    case 1:
      drawWarningPulse(ctx, 0, 0, sceneProgress, elapsedSec);
      break;
    case 2:
      drawInsightRings(ctx, 0, 0, sceneProgress, elapsedSec);
      break;
    case 3:
      drawDashboard(ctx, 0, 0, sceneProgress, elapsedSec);
      break;
    default:
      drawCtaButton(ctx, 0, 0, sceneProgress, elapsedSec);
  }
  ctx.restore();
}

function drawKaraokeCaptions(
  ctx: CanvasRenderingContext2D,
  words: TimedWord[],
  elapsedSec: number
) {
  if (!words.length) return;

  const { words: windowWords, activeIndex } = getKaraokeWindow(words, elapsedSec, 6);
  const captionY = VIDEO_HEIGHT - 188;

  ctx.fillStyle = "rgba(15,23,42,0.82)";
  ctx.strokeStyle = "rgba(129,140,248,0.35)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(28, captionY - 40, VIDEO_WIDTH - 56, 108, 18);
  ctx.fill();
  ctx.stroke();

  ctx.font = "700 30px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  let x = 52;
  const maxX = VIDEO_WIDTH - 52;
  let lineY = captionY + 8;

  windowWords.forEach((word, i) => {
    const isActive = i === activeIndex && elapsedSec >= word.start && elapsedSec < word.end;
    const isPast = elapsedSec >= word.end;
    const isFuture = elapsedSec < word.start;

    const scale = isActive ? 1.08 : 1;
    const display = word.text + " ";
    const width = ctx.measureText(display).width * scale;

    if (x + width > maxX) {
      x = 52;
      lineY += 42;
    }

    ctx.save();
    ctx.translate(x, lineY);
    ctx.scale(scale, scale);

    if (isActive) {
      ctx.fillStyle = "#fde047";
    } else if (isPast) {
      ctx.fillStyle = "rgba(255,255,255,0.85)";
    } else if (isFuture) {
      ctx.fillStyle = "rgba(148,163,184,0.55)";
    } else {
      ctx.fillStyle = "#fde047";
    }

    ctx.fillText(word.text, 0, 0);
    ctx.restore();

    x += width;
  });
}

function drawProgressBar(
  ctx: CanvasRenderingContext2D,
  elapsedSec: number,
  totalDuration: number,
  sceneCount: number,
  activeScene: number,
  discrete = false
) {
  const barW = VIDEO_WIDTH - 96;
  const x = 48;
  const y = VIDEO_HEIGHT - 48;
  const progress = discrete
    ? sceneCount > 1
      ? activeScene / (sceneCount - 1)
      : 1
    : Math.min(1, elapsedSec / totalDuration);

  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.beginPath();
  ctx.roundRect(x, y, barW, 6, 3);
  ctx.fill();

  ctx.fillStyle = "#a78bfa";
  ctx.beginPath();
  ctx.roundRect(x, y, barW * progress, 6, 3);
  ctx.fill();

  for (let i = 0; i < sceneCount; i++) {
    const dotX = x + (barW / Math.max(1, sceneCount - 1)) * i;
    ctx.beginPath();
    ctx.arc(dotX, y + 3, i === activeScene ? 7 : 4, 0, Math.PI * 2);
    ctx.fillStyle = i === activeScene ? "#e9d5ff" : "rgba(255,255,255,0.35)";
    ctx.fill();
  }
}

export type SceneTiming = { scene: ExplainerScene; start: number; end: number };

export type DrawFrameInput = {
  scenes: ExplainerScene[];
  timings: SceneTiming[];
  elapsedSec: number;
  words: TimedWord[];
  totalDuration: number;
  audience?: string;
  sceneImages: SceneImageMap;
  showCaptions?: boolean;
  /** When true, progress bar jumps per scene (for static-frame recording). */
  discreteProgress?: boolean;
};

type SceneLayoutInput = {
  timing: SceneTiming;
  elapsedSec: number;
  words: TimedWord[];
  audience?: string;
  slideX: number;
  opacity: number;
  sceneProgress: number;
  sceneImages?: SceneImageMap;
};

function drawSceneLabel(
  ctx: CanvasRenderingContext2D,
  label: string,
  y: number,
  sceneIndex?: number,
  sceneTotal?: number
) {
  ctx.font = "700 22px system-ui, sans-serif";
  const badge =
    sceneIndex !== undefined && sceneTotal !== undefined
      ? `${label.toUpperCase()} · ${sceneIndex + 1}/${sceneTotal}`
      : label.toUpperCase();
  const padX = 14;
  const w = ctx.measureText(badge).width + padX * 2;
  ctx.fillStyle = "rgba(99,102,241,0.35)";
  ctx.strokeStyle = "rgba(196,181,253,0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(44, y - 24, w, 34, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#e9d5ff";
  ctx.fillText(badge, 44 + padX, y);
}

function drawSpeedLines(ctx: CanvasRenderingContext2D, intensity: number, elapsedSec: number) {
  if (intensity <= 0) return;
  ctx.save();
  ctx.globalAlpha = intensity * 0.35;
  ctx.strokeStyle = "#c4b5fd";
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const y = 120 + i * 55 + (elapsedSec * 120) % 55;
    const len = 40 + (i % 3) * 30;
    ctx.beginPath();
    ctx.moveTo(VIDEO_WIDTH + 20, y);
    ctx.lineTo(VIDEO_WIDTH + 20 - len * intensity, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawScenePhoto(
  ctx: CanvasRenderingContext2D,
  bitmap: HTMLCanvasElement,
  opacity: number
) {
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.drawImage(bitmap, 0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
  ctx.restore();
}

function drawCinematicOverlay(ctx: CanvasRenderingContext2D) {
  const g = ctx.createLinearGradient(0, 0, 0, VIDEO_HEIGHT);
  g.addColorStop(0, "rgba(15,23,42,0.55)");
  g.addColorStop(0.25, "rgba(15,23,42,0.12)");
  g.addColorStop(0.5, "rgba(15,23,42,0.35)");
  g.addColorStop(0.72, "rgba(15,23,42,0.78)");
  g.addColorStop(1, "rgba(15,23,42,0.95)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

  ctx.fillStyle = "rgba(99,102,241,0.12)";
  ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
}

function drawPhotoSceneLayer(
  ctx: CanvasRenderingContext2D,
  input: SceneLayoutInput & { sceneImages: SceneImageMap; sceneIndex: number; sceneTotal: number }
) {
  const { timing, elapsedSec, audience, opacity, sceneImages, sceneIndex, sceneTotal } = input;
  const img = sceneImages.get(timing.scene.id);

  if (img) {
    drawScenePhoto(ctx, img, opacity);
  } else {
    ctx.save();
    ctx.globalAlpha = opacity;
    drawAnimatedBackground(ctx, elapsedSec);
    ctx.restore();
  }

  ctx.save();
  ctx.globalAlpha = opacity;
  drawCinematicOverlay(ctx);

  drawSceneLabel(ctx, timing.scene.label, audience ? 132 : 112, sceneIndex, sceneTotal);

  if (audience) {
    ctx.fillStyle = "rgba(196,181,253,0.9)";
    ctx.font = "500 16px system-ui, sans-serif";
    ctx.fillText(audience.slice(0, 40), 48, 158);
  }

  const snippet = timing.scene.text.trim();
  ctx.fillStyle = "#fff";
  ctx.font = "700 28px system-ui, sans-serif";
  const headlineLines = wrapText(ctx, snippet, HEADLINE_MAX_WIDTH).slice(0, 4);
  let hy = HEADLINE_Y;
  headlineLines.forEach((line) => {
    ctx.globalAlpha = opacity;
    ctx.fillText(line, HEADLINE_X, hy);
    hy += 38;
  });

  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawSceneContent(ctx: CanvasRenderingContext2D, input: SceneLayoutInput) {
  void input;
  void ctx;
}

function drawConfetti(ctx: CanvasRenderingContext2D, elapsedSec: number, intensity: number) {
  const colors = ["#22d3ee", "#818cf8", "#c4b5fd", "#fde047", "#f472b6"];
  for (let i = 0; i < 40; i++) {
    const seed = i * 97.13;
    const x = ((seed * 1.7 + elapsedSec * (60 + (i % 5) * 12)) % (VIDEO_WIDTH + 40)) - 20;
    const y = ((seed * 0.4 + elapsedSec * (45 + (i % 7) * 8)) % (VIDEO_HEIGHT * 0.65)) + 80;
    const size = 4 + (i % 4) * 2;
    ctx.globalAlpha = intensity * (0.35 + (i % 3) * 0.15);
    ctx.fillStyle = colors[i % colors.length];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(elapsedSec * 2 + seed);
    ctx.fillRect(-size / 2, -size / 2, size, size * 0.6);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

export function drawExplainerFrame(ctx: CanvasRenderingContext2D, input: DrawFrameInput) {
  const {
    scenes,
    timings,
    elapsedSec,
    words,
    totalDuration,
    audience,
    sceneImages,
    showCaptions,
    discreteProgress,
  } = input;
  const timing = findSceneAtTime(timings, elapsedSec);
  const sceneIndex = Math.max(0, timings.indexOf(timing));

  drawPhotoSceneLayer(ctx, {
    timing,
    elapsedSec,
    words,
    audience,
    slideX: 0,
    opacity: 1,
    sceneProgress: 1,
    sceneImages,
    sceneIndex,
    sceneTotal: scenes.length,
  });

  drawBrand(ctx);
  if (showCaptions) {
    drawKaraokeCaptions(ctx, words, elapsedSec);
  }
  drawProgressBar(
    ctx,
    elapsedSec,
    totalDuration,
    scenes.length,
    sceneIndex,
    discreteProgress
  );
}

export type OutroFrameInput = {
  elapsedSec: number;
  outroProgress: number;
  words: TimedWord[];
  totalDuration: number;
  audience?: string;
};

export function drawOutroFrame(ctx: CanvasRenderingContext2D, input: OutroFrameInput) {
  const { totalDuration } = input;

  const gradient = ctx.createLinearGradient(0, 0, 0, VIDEO_HEIGHT);
  gradient.addColorStop(0, "#1e1b4b");
  gradient.addColorStop(1, "#312e81");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

  const cx = VIDEO_WIDTH / 2;
  ctx.fillStyle = "#fff";
  ctx.font = "bold 52px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Try Talr", cx, 560);

  ctx.fillStyle = "#c4b5fd";
  ctx.font = "600 28px system-ui, sans-serif";
  ctx.fillText("talr.ai", cx, 610);
  ctx.textAlign = "left";

  drawProgressBar(ctx, totalDuration, totalDuration, 5, 4, true);
}
