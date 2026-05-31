import type { Connect, Plugin } from "vite";
import { EdgeTTS } from "edge-tts-universal";

const DEFAULT_VOICE = "en-US-JennyNeural";

type TtsWord = { text: string; start: number; end: number };

async function synthesizeEdgeTts(
  text: string,
  voice = DEFAULT_VOICE
): Promise<{ audio: Buffer; words: TtsWord[] }> {
  const trimmed = text.trim();
  if (!trimmed) throw new Error("TTS text is empty");

  const tts = new EdgeTTS(trimmed, voice);
  const result = await tts.synthesize();
  const arrayBuffer = await result.audio.arrayBuffer();

  const words: TtsWord[] = result.subtitle.map((entry) => ({
    text: entry.text,
    start: entry.offset / 10_000_000,
    end: (entry.offset + entry.duration) / 10_000_000,
  }));

  return { audio: Buffer.from(arrayBuffer), words };
}

function readJsonBody(
  req: Connect.IncomingMessage
): Promise<{ text?: string; voice?: string; includeTimings?: boolean }> {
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

function createLocalTtsMiddleware(): Connect.NextHandleFunction {
  return (req, res) => {
    if (req.method !== "POST") {
      res.statusCode = 405;
      res.setHeader("Allow", "POST");
      res.end("Method not allowed");
      return;
    }

    readJsonBody(req)
      .then(async ({ text, voice, includeTimings }) => {
        const { audio, words } = await synthesizeEdgeTts(text ?? "", voice);

        if (includeTimings) {
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Cache-Control", "no-store");
          res.end(
            JSON.stringify({
              audioBase64: audio.toString("base64"),
              words,
            })
          );
          return;
        }

        res.statusCode = 200;
        res.setHeader("Content-Type", "audio/mpeg");
        res.setHeader("Cache-Control", "no-store");
        res.end(audio);
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : "TTS failed";
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: message }));
      });
  };
}

export function localTtsPlugin(): Plugin {
  const middleware = createLocalTtsMiddleware();

  return {
    name: "local-tts",
    configureServer(server) {
      server.middlewares.use("/local-tts-api", middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use("/local-tts-api", middleware);
    },
  };
}
