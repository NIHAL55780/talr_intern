import type { ExplainerScene } from "./sceneParser";
import { prepareSceneCoverBitmap } from "./imagePrepare";

const CURATED_CROP = "auto=compress&cs=tinysrgb&w=1280&h=1920&fit=crop";

/** Fallback only — vetted Pexels IDs, objects/tech, no people. */
const CURATED_NO_PEOPLE = [
  `https://images.pexels.com/photos/1148820/pexels-photo-1148820.jpeg?${CURATED_CROP}`,
  `https://images.pexels.com/photos/577585/pexels-photo-577585.jpeg?${CURATED_CROP}`,
  `https://images.pexels.com/photos/270632/pexels-photo-270632.jpeg?${CURATED_CROP}`,
  `https://images.pexels.com/photos/373543/pexels-photo-373543.jpeg?${CURATED_CROP}`,
  `https://images.pexels.com/photos/325229/pexels-photo-325229.jpeg?${CURATED_CROP}`,
  `https://images.pexels.com/photos/1181244/pexels-photo-1181244.jpeg?${CURATED_CROP}`,
  `https://images.pexels.com/photos/259027/pexels-photo-259027.jpeg?${CURATED_CROP}`,
  `https://images.pexels.com/photos/546819/pexels-photo-546819.jpeg?${CURATED_CROP}`,
  `https://images.pexels.com/photos/7376/photography-technology-computer-blur.jpg?${CURATED_CROP}`,
  `https://images.pexels.com/photos/3861969/pexels-photo-3861969.jpeg?${CURATED_CROP}`,
];

const HUMAN_WORDS =
  /\b(people|person|team|manager|candidate|interview|handshake|face|portrait|meeting|crowd|woman|man|staff|employee|hr|recruiter|professional|resume|hiring|applicant|talent|worker|colleague|businessman|businesswoman)\b/gi;

const NO_PEOPLE_SUFFIX = "abstract technology minimal empty no people";

export type SceneImageMap = Map<number, HTMLCanvasElement>;

const imageCache = new Map<string, HTMLImageElement>();

function getPexelsBase(): string {
  return import.meta.env.DEV ? "/pexels-api" : "https://api.pexels.com";
}

function getPexelsKey(): string | undefined {
  return import.meta.env.VITE_PEXELS_API_KEY?.trim();
}

/**
 * curated — fixed whitelist only.
 * pexels — live search (requires API key).
 * default — Pexels when key is set, else curated fallback.
 */
export function useCuratedStockOnly(): boolean {
  const mode = import.meta.env.VITE_STOCK_MODE?.trim().toLowerCase();
  if (mode === "curated") return true;
  if (mode === "pexels") return !getPexelsKey();
  return !getPexelsKey();
}

export function isPexelsSearchEnabled(): boolean {
  return !useCuratedStockOnly() && Boolean(getPexelsKey());
}

export function sanitizeImageQuery(raw: string): string {
  const cleaned = raw
    .replace(HUMAN_WORDS, "")
    .replace(/\s+/g, " ")
    .trim();
  const base = cleaned || "saas dashboard laptop";
  if (/no people/i.test(base)) return base.slice(0, 90);
  return `${base} ${NO_PEOPLE_SUFFIX}`.slice(0, 90);
}

function photoSrc(photo: {
  src?: {
    original?: string;
    large2x?: string;
    large?: string;
    portrait?: string;
    medium?: string;
  };
}): string | null {
  return (
    photo.src?.original ??
    photo.src?.large2x ??
    photo.src?.large ??
    photo.src?.portrait ??
    photo.src?.medium ??
    null
  );
}

function loadImage(url: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(url);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imageCache.set(url, img);
      resolve(img);
    };
    img.onerror = () => reject(new Error(`Failed to load image: ${url.slice(0, 60)}`));
    img.src = url;
  });
}

type PexelsSearchContext = {
  sceneId: number;
  generationSeed: number;
  usedUrls: Set<string>;
};

async function searchPexelsUrl(query: string, ctx: PexelsSearchContext): Promise<string | null> {
  const key = getPexelsKey();
  if (!key) return null;

  const q = sanitizeImageQuery(query);
  const page = 1 + ((ctx.generationSeed + ctx.sceneId * 17) % 4);
  const url = `${getPexelsBase()}/v1/search?query=${encodeURIComponent(q)}&orientation=portrait&per_page=15&page=${page}&size=large`;
  const response = await fetch(url, { headers: { Authorization: key } });

  if (!response.ok) return null;

  const data = (await response.json()) as {
    photos?: {
      src?: {
        original?: string;
        large2x?: string;
        large?: string;
        portrait?: string;
        medium?: string;
      };
    }[];
  };

  const photos = data.photos ?? [];
  if (!photos.length) return null;

  const start =
    (ctx.generationSeed + ctx.sceneId * 31) % Math.max(1, photos.length);

  for (let offset = 0; offset < photos.length; offset++) {
    const pick = photos[(start + offset) % photos.length];
    const src = photoSrc(pick);
    if (src && !ctx.usedUrls.has(src)) {
      ctx.usedUrls.add(src);
      return src;
    }
  }

  const fallback = photoSrc(photos[ctx.sceneId % photos.length]);
  if (fallback) ctx.usedUrls.add(fallback);
  return fallback;
}

function curatedUrl(sceneId: number, generationSeed: number): string {
  const idx = (sceneId + generationSeed) % CURATED_NO_PEOPLE.length;
  return CURATED_NO_PEOPLE[idx];
}

export async function resolveSceneImageUrl(
  scene: ExplainerScene,
  ctx: PexelsSearchContext
): Promise<string> {
  if (isPexelsSearchEnabled()) {
    const query = scene.imageQuery ?? "saas analytics dashboard";
    const fromApi = await searchPexelsUrl(query, ctx);
    if (fromApi) return fromApi;
  }
  return curatedUrl(scene.id, ctx.generationSeed);
}

export async function loadSceneImages(scenes: ExplainerScene[]): Promise<SceneImageMap> {
  const map: SceneImageMap = new Map();
  const generationSeed = Math.floor(Math.random() * 10_000);
  const usedUrls = new Set<string>();

  const results = await Promise.allSettled(
    scenes.map(async (scene) => {
      const ctx: PexelsSearchContext = { sceneId: scene.id, generationSeed, usedUrls };
      const url = await resolveSceneImageUrl(scene, ctx);
      const img = await loadImage(url);
      return { id: scene.id, bitmap: prepareSceneCoverBitmap(img) };
    })
  );

  for (const result of results) {
    if (result.status === "fulfilled") {
      map.set(result.value.id, result.value.bitmap);
    }
  }

  for (const scene of scenes) {
    if (map.has(scene.id)) continue;
    try {
      const fallback = curatedUrl(scene.id, generationSeed + scene.id);
      const img = await loadImage(fallback);
      map.set(scene.id, prepareSceneCoverBitmap(img));
    } catch {
      /* filled below */
    }
  }

  if (!map.size && scenes.length) {
    const img = await loadImage(CURATED_NO_PEOPLE[0]);
    const bitmap = prepareSceneCoverBitmap(img);
    scenes.forEach((s) => map.set(s.id, bitmap));
  }

  return map;
}

export { NO_PEOPLE_SUFFIX };
