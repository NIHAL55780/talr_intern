import { useEffect, useRef, useState } from "react";

import { ExternalLink, Loader2, Sparkles } from "lucide-react";

import { toast } from "sonner";

import { Checkbox } from "./ui/checkbox";
import { Label } from "./ui/label";
import { Button } from "./ui/button";

import {

  generateAnimatedExplainerVideo,

  isWaveSpeedConfigured,

} from "../services/wavespeedVideo";

import { TOP_UP_URL } from "../services/waveSpeedErrors";

import {

  createAudioPreviewUrl as createWaveSpeedPreviewUrl,

  generateSpeechFromScript,

  isTtsConfigured,

} from "../services/ttsService";

import { generateLocalExplainerVideo } from "../services/localExplainer/localExplainerVideo";

import {

  createAudioPreviewUrl as createLocalPreviewUrl,

  synthesizeLocalSpeech,

} from "../services/localExplainer/localTts";

import { isLocalVideoMode, isWaveSpeedVideoMode } from "../services/videoMode";



type AnimatedVideoPanelProps = {

  script: string;

  audience?: string;

};



export function AnimatedVideoPanel({ script, audience }: AnimatedVideoPanelProps) {

  const [isGenerating, setIsGenerating] = useState(false);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);

  const [hadAudio, setHadAudio] = useState(false);
  const [videoFormat, setVideoFormat] = useState<"mp4" | "webm">("webm");
  const [showCaptions, setShowCaptions] = useState(false);

  const audioRevokeRef = useRef<string | null>(null);

  const videoRevokeRef = useRef<string | null>(null);



  const useLocal = isLocalVideoMode();

  const waveSpeedReady = isWaveSpeedConfigured();

  const waveSpeedTtsReady = isTtsConfigured();

  const voiceReady = useLocal || waveSpeedTtsReady;

  const canGenerate = useLocal || waveSpeedReady;



  useEffect(() => {

    return () => {

      if (audioRevokeRef.current) URL.revokeObjectURL(audioRevokeRef.current);

      if (videoRevokeRef.current) URL.revokeObjectURL(videoRevokeRef.current);

    };

  }, []);



  const setVideoResult = (url: string | null, audio: boolean, format: "mp4" | "webm" = "webm") => {

    if (videoRevokeRef.current) URL.revokeObjectURL(videoRevokeRef.current);

    videoRevokeRef.current = url?.startsWith("blob:") ? url : null;

    setVideoUrl(url);

    setHadAudio(audio);
    setVideoFormat(format);

  };



  const handlePreviewVoice = async () => {

    if (!script.trim()) {

      toast.error("Add or generate a TikTok script first");

      return;

    }

    if (!voiceReady) {

      toast.error("Voice preview requires local mode (default) or WaveSpeed TTS");

      return;

    }



    try {

      if (useLocal) {

        const result = await synthesizeLocalSpeech(script);

        const blob = result instanceof Blob ? result : result.blob;

        if (audioRevokeRef.current) URL.revokeObjectURL(audioRevokeRef.current);

        const url = createLocalPreviewUrl(blob);

        audioRevokeRef.current = url;

        setAudioPreviewUrl(url);

      } else {

        const speech = await generateSpeechFromScript(script);

        if (audioRevokeRef.current) URL.revokeObjectURL(audioRevokeRef.current);

        audioRevokeRef.current = null;



        if (speech.hostedAudioUrl) {

          setAudioPreviewUrl(speech.hostedAudioUrl);

        } else if (speech.blob instanceof Blob && speech.blob.size > 0) {

          const url = createWaveSpeedPreviewUrl(speech.blob);

          audioRevokeRef.current = url;

          setAudioPreviewUrl(url);

        } else {

          throw new Error("TTS returned empty audio");

        }

      }

      toast.success("Voice preview ready");

    } catch (err) {

      const message = err instanceof Error ? err.message : "TTS failed";

      toast.error(message.slice(0, 200));

    }

  };



  const handleGenerate = async () => {

    if (!script.trim()) {

      toast.error("Add or generate a TikTok script first");

      return;

    }

    if (!canGenerate) {

      toast.error("Video generation unavailable — use local mode (default) or add WaveSpeed key");

      return;

    }



    setIsGenerating(true);

    setVideoResult(null, false);

    setStatusMessage("Starting…");



    try {

      if (useLocal) {

        const result = await generateLocalExplainerVideo(script, {

          audience,

          showCaptions,

          onStatus: setStatusMessage,

        });

        setVideoResult(result.videoUrl, result.hadAudio, result.format);

        setStatusMessage(null);

        toast.success(
          `Video ready (${result.sceneCount} scenes) — ${result.format === "mp4" ? "MP4" : "WebM"}`
        );

      } else {

        const result = await generateAnimatedExplainerVideo(script, {

          audience,

          onStatus: setStatusMessage,

        });

        setVideoResult(result.videoUrl ?? null, result.hadAudio);

        setStatusMessage(null);

        toast.success(

          result.hadAudio

            ? "Animated video with voiceover is ready!"

            : "Silent animated video ready — run Preview voice to debug TTS"

        );

      }

    } catch (err) {

      const message = err instanceof Error ? err.message : "Video generation failed";

      setStatusMessage(null);

      toast.error(message.slice(0, 220));

      console.error(err);

    } finally {

      setIsGenerating(false);

    }

  };



  return (

    <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 space-y-3">

      <div className="flex flex-wrap items-start justify-between gap-3">

        <div>

          <p className="text-sm font-semibold text-indigo-900 flex items-center gap-2">

            <Sparkles className="h-4 w-4" />

            {useLocal ? "Animated explainer (free, in-browser)" : "Animated explainer (Wan + TTS)"}

          </p>

          <p className="text-xs text-indigo-800/80 mt-1 max-w-lg">

            {useLocal

              ? "Dynamic Pexels photos + FFmpeg MP4 (smooth crossfade) or browser WebM fallback."

              : "Motion graphics — no human faces. Script → WaveSpeed TTS → Wan 2.6 multi-shot video."}

          </p>

        </div>

        <div className="flex flex-wrap gap-2 shrink-0">

          <Button

            variant="outline"

            className="rounded-xl"

            disabled={isGenerating || !script.trim() || !voiceReady}

            onClick={handlePreviewVoice}

          >

            Preview voice

          </Button>

          <Button

            className="rounded-xl bg-indigo-600 hover:bg-indigo-700"

            disabled={isGenerating || !script.trim() || !canGenerate}

            onClick={handleGenerate}

          >

            {isGenerating ? (

              <>

                <Loader2 className="h-4 w-4 mr-2 animate-spin" />

                Generating…

              </>

            ) : (

              <>

                <Sparkles className="h-4 w-4 mr-2" />

                Generate animated video

              </>

            )}

          </Button>

        </div>

      </div>



      {useLocal && (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-slate-700 bg-white/80 border border-slate-200 rounded-lg p-2">
            <strong>Local mode</strong> — Groq + Pexels (original/large2x photos). FFmpeg renders MP4 when
            installed; otherwise browser WebM. Add <code className="bg-white/80 px-1 rounded">VITE_PEXELS_API_KEY</code>.
            Set <code className="bg-white/80 px-1 rounded">VITE_VIDEO_RENDER=canvas</code> to skip FFmpeg.
          </p>
          <div className="flex items-center gap-2">
            <Checkbox
              id="show-captions"
              checked={showCaptions}
              disabled={isGenerating}
              onCheckedChange={(checked) => setShowCaptions(checked === true)}
            />
            <Label htmlFor="show-captions" className="text-sm text-indigo-900 cursor-pointer">
              Show synced word captions (off by default — scene text is already on screen)
            </Label>
          </div>
        </div>
      )}



      {!useLocal && !waveSpeedReady && (

        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2">

          WaveSpeed mode needs <code className="bg-white/80 px-1 rounded">VITE_WAVESPEED_API_KEY</code>{" "}

          or set <code className="bg-white/80 px-1 rounded">VITE_VIDEO_MODE=local</code> for free

          generation.

        </p>

      )}



      {!useLocal && waveSpeedReady && (

        <p className="text-xs text-slate-700 bg-white/80 border border-slate-200 rounded-lg p-2">

          Voice uses <strong>WaveSpeed MiniMax TTS</strong>. Each Wan video (~5s) uses more

          credits (~$0.50 at 720p).{" "}

          <a

            href={TOP_UP_URL}

            target="_blank"

            rel="noopener noreferrer"

            className="text-indigo-700 underline"

          >

            Top up WaveSpeed

          </a>{" "}

          if you see &quot;Insufficient credits&quot;, or switch to{" "}

          <code className="bg-white/80 px-1 rounded">VITE_VIDEO_MODE=local</code>.

        </p>

      )}



      {audioPreviewUrl && (

        <audio src={audioPreviewUrl} controls className="w-full max-w-md" />

      )}



      {isGenerating && statusMessage && (

        <p className="text-sm text-indigo-800 flex items-center gap-2">

          <Loader2 className="h-4 w-4 animate-spin shrink-0" />

          {statusMessage}

        </p>

      )}



      {videoUrl && (

        <div className="space-y-2">

          {!hadAudio && isWaveSpeedVideoMode() && (

            <p className="text-xs text-amber-800">

              This clip may be silent — TTS failed or was skipped. Check WaveSpeed credits and

              try Preview voice first.

            </p>

          )}

          <video

            src={videoUrl}

            controls

            className="w-full max-w-md rounded-xl border border-slate-200 bg-black"

            playsInline

          />

          <a

            href={videoUrl}

            download={`talr-explainer.${videoFormat}`}

            className="inline-flex items-center gap-1 text-sm text-indigo-700 hover:underline"

          >

            Download video

            <ExternalLink className="h-3.5 w-3.5" />

          </a>

        </div>

      )}

    </div>

  );

}


