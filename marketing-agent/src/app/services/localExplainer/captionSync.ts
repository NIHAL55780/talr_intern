import type { ExplainerScene, SceneTiming } from "./sceneParser";
import { buildSceneTimings } from "./sceneParser";

export type TimedWord = {
  text: string;
  start: number;
  end: number;
};

/** Edge TTS uses 100-nanosecond units. */
export function wordBoundaryToSeconds(offset: number, duration: number) {
  const start = offset / 10_000_000;
  const end = (offset + duration) / 10_000_000;
  return { start, end };
}

function normalizeToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9']/g, "");
}

/** Skip tokens that TTS often expands or reads differently. */
function isSkippableToken(token: string): boolean {
  const n = normalizeToken(token);
  if (!n) return true;
  if (/^\d+$/.test(n)) return true;
  if (n.includes(".") && (n.includes("ai") || n.includes("com"))) return true;
  return false;
}

function tokensMatch(target: string, candidate: string): boolean {
  if (!target || !candidate) return false;
  if (candidate === target) return true;
  if (candidate.startsWith(target) || target.startsWith(candidate)) return true;
  if (target.length >= 4 && candidate.length >= 4) {
    const prefix = Math.min(4, target.length, candidate.length);
    return target.slice(0, prefix) === candidate.slice(0, prefix);
  }
  return false;
}

/**
 * Split TTS words proportionally by each scene's word count.
 * Reliable even when "100" → "one hundred" or URLs differ.
 */
export function buildSceneTimingsFromWordProportion(
  scenes: ExplainerScene[],
  words: TimedWord[],
  totalDuration: number
): SceneTiming[] {
  if (!words.length || !scenes.length) return [];

  const totalScriptWords = scenes.reduce((sum, s) => sum + Math.max(1, s.wordCount), 0);
  let wordCursor = 0;
  const timings: SceneTiming[] = [];

  for (let i = 0; i < scenes.length; i++) {
    const scene = scenes[i];
    const isLast = i === scenes.length - 1;
    const remainingWords = words.length - wordCursor;
    const remainingScenes = scenes.length - i;

    let take = isLast
      ? remainingWords
      : Math.max(1, Math.round((scene.wordCount / totalScriptWords) * words.length));

    take = Math.min(take, remainingWords - (remainingScenes - 1));
    if (take < 1) take = 1;

    const slice = words.slice(wordCursor, wordCursor + take);
    wordCursor += slice.length;

    if (!slice.length) continue;

    timings.push({
      scene,
      start: slice[0].start,
      end: slice[slice.length - 1].end,
    });
  }

  if (timings.length !== scenes.length) return [];

  timings[0].start = 0;
  for (let i = 0; i < timings.length - 1; i++) {
    timings[i].end = timings[i + 1].start;
  }
  timings[timings.length - 1].end = totalDuration;

  return timings;
}

/** Token-by-token sync — used as secondary refinement only. */
export function buildSceneTimingsFromWords(
  scenes: ExplainerScene[],
  words: TimedWord[],
  totalDuration: number
): SceneTiming[] {
  if (!words.length) return [];

  let cursor = 0;
  const timings: SceneTiming[] = [];

  for (const scene of scenes) {
    const tokens = scene.text.split(/\s+/).filter(Boolean);
    const matched: TimedWord[] = [];
    let misses = 0;

    for (const token of tokens) {
      if (isSkippableToken(token)) continue;

      const target = normalizeToken(token);
      if (!target) continue;

      let found = false;
      const searchLimit = Math.min(words.length, cursor + 12);

      for (let i = cursor; i < searchLimit; i++) {
        const candidate = normalizeToken(words[i].text);
        if (!candidate) continue;
        if (tokensMatch(target, candidate)) {
          matched.push(words[i]);
          cursor = i + 1;
          found = true;
          break;
        }
      }

      if (!found) {
        misses++;
        if (misses > 3) break;
      }
    }

    if (matched.length) {
      timings.push({
        scene,
        start: matched[0].start,
        end: matched[matched.length - 1].end,
      });
    }
  }

  if (timings.length !== scenes.length) return [];

  timings[0].start = 0;
  for (let i = 0; i < timings.length - 1; i++) {
    timings[i].end = Math.max(timings[i].end, timings[i + 1].start);
  }
  timings[timings.length - 1].end = totalDuration;

  return timings;
}

/** Pick the best available timing strategy — always returns one entry per scene. */
export function resolveSceneTimings(
  scenes: ExplainerScene[],
  words: TimedWord[],
  totalDuration: number
): SceneTiming[] {
  if (!scenes.length) return [];

  const proportion = buildSceneTimingsFromWordProportion(scenes, words, totalDuration);
  if (proportion.length === scenes.length) return proportion;

  const tokenSync = buildSceneTimingsFromWords(scenes, words, totalDuration);
  if (tokenSync.length === scenes.length) return tokenSync;

  return buildSceneTimings(scenes, totalDuration);
}

export function findSceneAtTime(timings: SceneTiming[], elapsedSec: number): SceneTiming {
  const match =
    timings.find((t) => elapsedSec >= t.start && elapsedSec < t.end) ??
    timings[timings.length - 1];
  return match;
}

export function getKaraokeWindow(words: TimedWord[], elapsedSec: number, radius = 4) {
  let activeIndex = words.findIndex((w) => elapsedSec >= w.start && elapsedSec < w.end);
  if (activeIndex === -1) {
    activeIndex = words.findIndex((w) => w.start > elapsedSec);
    if (activeIndex === -1) activeIndex = words.length - 1;
    else activeIndex = Math.max(0, activeIndex - 1);
  }

  const start = Math.max(0, activeIndex - radius);
  const end = Math.min(words.length, activeIndex + radius + 1);
  return { words: words.slice(start, end), activeIndex: activeIndex - start, globalActive: activeIndex };
}

export function sceneTransitionProgress(
  timing: { start: number; end: number },
  elapsedSec: number,
  transitionSec = 0.45
): number {
  const local = elapsedSec - timing.start;
  return Math.min(1, Math.max(0, local / transitionSec));
}
