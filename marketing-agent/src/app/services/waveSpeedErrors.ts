const TOP_UP_URL = "https://wavespeed.ai/top-up";

export function formatWaveSpeedError(status: number, raw: string): string {
  let message = raw;
  try {
    const json = JSON.parse(raw) as { message?: string; code?: number };
    if (json.message) message = json.message;
  } catch {
    /* use raw text */
  }

  if (/insufficient credits/i.test(message)) {
    return (
      `WaveSpeed credits are too low for video generation. ` +
      `Top up at ${TOP_UP_URL} (Wan ~$0.50 per 5s at 720p; TTS is cheaper).`
    );
  }

  if (/unauthorized/i.test(message) || status === 401) {
    return "WaveSpeed API key invalid. Check VITE_WAVESPEED_API_KEY in .env.";
  }

  return message || `WaveSpeed error (${status})`;
}

export { TOP_UP_URL };
