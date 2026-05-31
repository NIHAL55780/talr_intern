const VIDEO_WIDTH = 720;
const VIDEO_HEIGHT = 1280;

/** Downscale scene photo once — Ken Burns then transforms a small bitmap (much faster). */
export function prepareSceneCoverBitmap(img: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = VIDEO_WIDTH;
  canvas.height = VIDEO_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return canvas;

  const scale = Math.max(VIDEO_WIDTH / iw, VIDEO_HEIGHT / ih) * 1.2;
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, (VIDEO_WIDTH - dw) / 2, (VIDEO_HEIGHT - dh) / 2, dw, dh);
  return canvas;
}

function isBackgroundPixel(r: number, g: number, b: number, a: number): boolean {
  if (a < 8) return true;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  // Checkerboard / gray / white backdrop baked into export
  if (max - min < 28 && max > 155) return true;
  if (r > 240 && g > 240 && b > 240) return true;
  return false;
}

function trimTransparentCanvas(source: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = source.getContext("2d");
  if (!ctx) return source;

  const { width, height } = source;
  const data = ctx.getImageData(0, 0, width, height).data;
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 12) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
  }

  if (maxX <= minX || maxY <= minY) return source;

  const pad = 4;
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(width - 1, maxX + pad);
  maxY = Math.min(height - 1, maxY + pad);

  const cropped = document.createElement("canvas");
  cropped.width = maxX - minX + 1;
  cropped.height = maxY - minY + 1;
  cropped.getContext("2d")?.drawImage(source, minX, minY, cropped.width, cropped.height, 0, 0, cropped.width, cropped.height);
  return cropped;
}

/**
 * Remove baked-in checkerboard / white backdrop via edge flood-fill.
 */
export function processMascotTransparency(source: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = source.naturalWidth;
  canvas.height = source.naturalHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.drawImage(source, 0, 0);
  const { width, height } = canvas;
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const visited = new Uint8Array(width * height);
  const queue: number[] = [];

  const tryPush = (x: number, y: number) => {
    const vi = y * width + x;
    if (visited[vi]) return;
    const idx = vi * 4;
    if (!isBackgroundPixel(data[idx], data[idx + 1], data[idx + 2], data[idx + 3])) return;
    visited[vi] = 1;
    queue.push(x, y);
  };

  for (let x = 0; x < width; x++) {
    tryPush(x, 0);
    tryPush(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    tryPush(0, y);
    tryPush(width - 1, y);
  }

  while (queue.length) {
    const y = queue.pop()!;
    const x = queue.pop()!;
    const idx = (y * width + x) * 4;
    data[idx + 3] = 0;

    if (x > 0) tryPush(x - 1, y);
    if (x < width - 1) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y < height - 1) tryPush(x, y + 1);
  }

  // Soften light fringe pixels adjacent to transparency
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      if (data[idx + 3] === 0) continue;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      if (Math.max(r, g, b) - Math.min(r, g, b) > 24) continue;

      let nearClear = false;
      for (const [dx, dy] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]) {
        const ni = ((y + dy) * width + (x + dx)) * 4;
        if (data[ni + 3] === 0) {
          nearClear = true;
          break;
        }
      }
      if (nearClear && Math.max(r, g, b) > 195) {
        data[idx + 3] = Math.round(data[idx + 3] * 0.25);
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return trimTransparentCanvas(canvas);
}

export type DrawableSource = HTMLCanvasElement | HTMLImageElement;

export function drawDrawable(
  ctx: CanvasRenderingContext2D,
  source: DrawableSource,
  dx: number,
  dy: number,
  dw: number,
  dh: number
) {
  ctx.drawImage(source, dx, dy, dw, dh);
}
