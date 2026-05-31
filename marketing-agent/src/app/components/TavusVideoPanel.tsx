import { useState } from "react";
import { ExternalLink, Loader2, Video } from "lucide-react";
import { toast } from "sonner";
import { Button } from "./ui/button";
import {
  generateTavusVideoFromScript,
  getPlayableVideoUrl,
  isTavusConfigured,
  prepareScriptForTavus,
} from "../services/tavusVideo";
import type { TavusVideoRecord } from "../services/tavusVideo";

type TavusVideoPanelProps = {
  script: string;
};

export function TavusVideoPanel({ script }: TavusVideoPanelProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [video, setVideo] = useState<TavusVideoRecord | null>(null);

  const configured = isTavusConfigured();
  const previewScript = prepareScriptForTavus(script);
  const playableUrl = video ? getPlayableVideoUrl(video) : undefined;

  const handleGenerate = async () => {
    if (!script.trim()) {
      toast.error("Add or generate a TikTok script first");
      return;
    }
    if (!configured) {
      toast.error("Add VITE_TAVUS_API_KEY and VITE_TAVUS_REPLICA_ID to .env");
      return;
    }

    setIsGenerating(true);
    setVideo(null);
    setStatusMessage("Connecting to Tavus…");

    try {
      const result = await generateTavusVideoFromScript(script, setStatusMessage);
      setVideo(result);
      setStatusMessage(null);
      toast.success("Tavus video is ready!");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Video generation failed";
      setStatusMessage(null);
      toast.error(message.slice(0, 160));
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="mt-4 rounded-xl border border-violet-200 bg-violet-50/60 p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-violet-900 flex items-center gap-2">
            <Video className="h-4 w-4" />
            Generate video with Tavus
          </p>
          <p className="text-xs text-violet-800/80 mt-1 max-w-lg">
            Sends the script above to your Tavus replica (single speaker). Rendering usually
            takes a few minutes.
          </p>
        </div>
        <Button
          className="rounded-xl bg-violet-600 hover:bg-violet-700 shrink-0"
          disabled={isGenerating || !script.trim()}
          onClick={handleGenerate}
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Generating…
            </>
          ) : (
            <>
              <Video className="h-4 w-4 mr-2" />
              Generate video
            </>
          )}
        </Button>
      </div>

      {!configured && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2">
          Add <code className="bg-white/80 px-1 rounded">VITE_TAVUS_API_KEY</code> and{" "}
          <code className="bg-white/80 px-1 rounded">VITE_TAVUS_REPLICA_ID</code> to your{" "}
          <code className="bg-white/80 px-1 rounded">.env</code> file, then restart{" "}
          <code className="bg-white/80 px-1 rounded">npm run dev</code>. In dev, requests
          go through a Vite proxy to avoid CORS issues.
        </p>
      )}

      {configured && (
        <p className="text-xs text-slate-600">
          Script sent to Tavus: ~{previewScript.split(/\s+/).filter(Boolean).length} words
        </p>
      )}

      {isGenerating && statusMessage && (
        <p className="text-sm text-violet-800 flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
          {statusMessage}
        </p>
      )}

      {playableUrl && (
        <div className="space-y-2">
          <video
            src={playableUrl}
            controls
            className="w-full max-w-md rounded-xl border border-slate-200 bg-black"
            playsInline
          />
          <a
            href={playableUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm text-violet-700 hover:underline"
          >
            Open / download video
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}
    </div>
  );
}
