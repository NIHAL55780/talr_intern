import { useEffect, useState } from "react";
import { Copy, Check, Download, Zap, Shuffle, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import type { ContentBundle } from "../data/contentMockData";
import { AUDIENCE_LABELS } from "../data/contentMockData";
import { AnimatedVideoPanel } from "./AnimatedVideoPanel";
import { TavusVideoPanel } from "./TavusVideoPanel";

function HookList({
  hooks,
  prefix,
  copiedIndex,
  onCopy,
  onUseHook,
}: {
  hooks: string[];
  prefix: string;
  copiedIndex: string | null;
  onCopy: (text: string, id: string) => void;
  onUseHook: (hook: string) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-600 font-medium">
          {hooks.length} hooks
        </p>
        <Button
          variant="outline"
          size="sm"
          className="rounded-xl"
          onClick={() => onCopy(hooks.join("\n\n"), `${prefix}-all`)}
        >
          {copiedIndex === `${prefix}-all` ? (
            <Check className="w-4 h-4 text-green-600" />
          ) : (
            <>
              <Copy className="w-4 h-4" />
              Copy all
            </>
          )}
        </Button>
      </div>
      {hooks.map((hook, idx) => (
        <Card key={idx} className="border-0 shadow-sm rounded-2xl hover:shadow-md transition-shadow">
          <CardContent className="p-5">
            <div className="flex items-start justify-between gap-4">
              <p className="flex-1 text-slate-700 font-medium">{hook}</p>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-xl"
                  onClick={() => onCopy(hook, `${prefix}-${idx}`)}
                >
                  {copiedIndex === `${prefix}-${idx}` ? (
                    <Check className="w-4 h-4 text-green-600" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="rounded-xl"
                  onClick={() => onUseHook(hook)}
                >
                  Use
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

type Props = {
  bundle: ContentBundle;
  sourceIdea: string;
  platform: string;
  tone: string;
  audience: string;
  copiedIndex: string | null;
  onCopy: (text: string, id: string) => void;
  onExportCarousel: () => void;
  selectedHook: string | null;
  onSelectHook: (hook: string) => void;
  onApplySelectedHook: () => void;
};

export function CreateOutputSections({
  bundle,
  sourceIdea,
  platform,
  tone,
  audience,
  copiedIndex,
  onCopy,
  onExportCarousel,
  selectedHook,
  onSelectHook,
  onApplySelectedHook,
}: Props) {
  const [editableTikTokScript, setEditableTikTokScript] = useState(
    bundle.remix.tiktokScript,
  );

  useEffect(() => {
    setEditableTikTokScript(bundle.remix.tiktokScript);
  }, [bundle.remix.tiktokScript]);

  const recommendedTab =
    platform === "tiktok"
      ? "tiktok"
      : tone === "educational"
        ? "data"
        : tone === "professional"
          ? "story"
          : "contrarian";

  return (
    <div className="space-y-10">
      {sourceIdea && (
        <Card className="border-0 shadow-sm rounded-2xl bg-indigo-50">
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wide mb-1">
              Source idea
            </p>
            <p className="text-slate-800 font-medium">{sourceIdea}</p>
          </CardContent>
        </Card>
      )}

      <section>
        <div className="flex items-center gap-2 mb-4">
          <Zap className="w-5 h-5 text-purple-600" />
            <h2 className="text-xl font-semibold">Viral hooks</h2>
            <span className="text-sm text-slate-500">
              First lines only — {platform === "tiktok" ? "TikTok" : "LinkedIn"} · {tone} · {audience}
            </span>
        </div>
        <div className="flex items-center justify-between gap-3 mb-3">
          <p className="text-sm text-slate-600">
            Recommended:{" "}
            <span className="font-semibold text-slate-800">
              {recommendedTab === "tiktok"
                ? "TikTok hooks"
                : recommendedTab === "data"
                  ? "Data-style"
                  : recommendedTab === "story"
                    ? "Story-style"
                    : "Contrarian"}
            </span>
          </p>
          <Button
            variant="outline"
            size="sm"
            className="rounded-xl"
            disabled={!selectedHook}
            onClick={onApplySelectedHook}
          >
            Apply selected hook
          </Button>
        </div>

        <Tabs defaultValue={recommendedTab} className="space-y-4">
          <TabsList className="bg-white border border-slate-200 p-1 rounded-2xl shadow-sm flex-wrap h-auto">
            <TabsTrigger value="contrarian" className="rounded-xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white">
              Contrarian
            </TabsTrigger>
            <TabsTrigger value="data" className="rounded-xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white">
              Data-style
            </TabsTrigger>
            <TabsTrigger value="story" className="rounded-xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white">
              Story-style
            </TabsTrigger>
            <TabsTrigger value="tiktok" className="rounded-xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white">
              TikTok hooks
            </TabsTrigger>
          </TabsList>
          <TabsContent value="contrarian">
            <HookList
              hooks={bundle.hooks.contrarian}
              prefix="contrarian"
              copiedIndex={copiedIndex}
              onCopy={onCopy}
              onUseHook={onSelectHook}
            />
          </TabsContent>
          <TabsContent value="data">
            <HookList
              hooks={bundle.hooks.data}
              prefix="data"
              copiedIndex={copiedIndex}
              onCopy={onCopy}
              onUseHook={onSelectHook}
            />
          </TabsContent>
          <TabsContent value="story">
            <HookList
              hooks={bundle.hooks.story}
              prefix="story"
              copiedIndex={copiedIndex}
              onCopy={onCopy}
              onUseHook={onSelectHook}
            />
          </TabsContent>
          <TabsContent value="tiktok">
            <HookList
              hooks={bundle.hooks.tiktok}
              prefix="tiktok-hook"
              copiedIndex={copiedIndex}
              onCopy={onCopy}
              onUseHook={onSelectHook}
            />
          </TabsContent>
        </Tabs>
      </section>

      <section>
        <div className="flex items-center gap-2 mb-4">
          <Shuffle className="w-5 h-5 text-emerald-600" />
            <h2 className="text-xl font-semibold">Remixed content</h2>
            <span className="text-sm text-slate-500">
              Full posts & scripts — same idea, not built from hooks above
            </span>
        </div>
        <Tabs defaultValue="linkedin" className="space-y-4">
          <TabsList className="bg-white border border-slate-200 p-1 rounded-2xl shadow-sm flex-wrap h-auto">
            <TabsTrigger value="linkedin" className="rounded-xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white">
              LinkedIn post
            </TabsTrigger>
            <TabsTrigger value="carousel" className="rounded-xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white">
              Carousel
            </TabsTrigger>
            <TabsTrigger value="tiktok-script" className="rounded-xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white">
              TikTok script
            </TabsTrigger>
            <TabsTrigger value="comments" className="rounded-xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white">
              Comments
            </TabsTrigger>
            <TabsTrigger value="hashtags" className="rounded-xl data-[state=active]:bg-indigo-600 data-[state=active]:text-white">
              Hashtags
            </TabsTrigger>
          </TabsList>
          <TabsContent value="linkedin">
            <Card className="border-0 shadow-sm rounded-2xl">
              <CardContent className="p-6">
                <div className="flex justify-between mb-4">
                  <h3 className="font-semibold">LinkedIn post</h3>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-xl"
                      onClick={() => onCopy(bundle.remix.linkedinPost, "linkedin-post")}
                    >
                      {copiedIndex === "linkedin-post" ? (
                        <Check className="w-4 h-4 text-green-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                    <Button
                      size="sm"
                      className="rounded-xl bg-indigo-600 hover:bg-indigo-700"
                      onClick={() => {
                        toast.success("Posted to LinkedIn (dummy)");
                        console.log("[dummy] LinkedIn post payload:", bundle.remix.linkedinPost);
                      }}
                    >
                      <Send className="w-4 h-4 mr-2" />
                      Post
                    </Button>
                  </div>
                </div>
                <div className="bg-slate-50 rounded-xl p-6">
                  <pre className="whitespace-pre-wrap font-sans text-slate-700 text-sm">{bundle.remix.linkedinPost}</pre>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="carousel">
            <Card className="border-0 shadow-sm rounded-2xl">
              <CardContent className="p-6">
                <div className="flex justify-between mb-4">
                  <h3 className="font-semibold">LinkedIn carousel idea</h3>
                  <Button variant="outline" size="sm" className="rounded-xl" onClick={onExportCarousel}>
                    <Download className="w-4 h-4 mr-2" />
                    Export
                  </Button>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {bundle.remix.carousel.map((slide) => (
                    <div
                      key={slide.number}
                      className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl p-4 aspect-square flex flex-col justify-center items-center text-white text-center"
                    >
                      <div className="text-xs mb-2 opacity-75">Slide {slide.number}</div>
                      <div className="font-semibold text-sm mb-1">{slide.title}</div>
                      {slide.subtitle && <div className="text-xs opacity-90">{slide.subtitle}</div>}
                      {slide.content && (
                        <div className="text-xs mt-2 opacity-90 whitespace-pre-line">{slide.content}</div>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="tiktok-script">
            <Card className="border-0 shadow-sm rounded-2xl">
              <CardContent className="p-6">
                <div className="flex justify-between mb-2 gap-4">
                  <div>
                    <h3 className="font-semibold">TikTok script</h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-lg">
                      Voiceover script for animated explainers (~45–60 sec, ~90–130 words).
                      Use <strong>Generate animated video</strong> for free in-browser motion graphics.
                      Used for TTS + motion graphics — no on-camera speaker.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-xl"
                      onClick={() => onCopy(editableTikTokScript, "tiktok-script")}
                    >
                      {copiedIndex === "tiktok-script" ? (
                        <Check className="w-4 h-4 text-green-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </Button>
                    <Button
                      size="sm"
                      className="rounded-xl bg-indigo-600 hover:bg-indigo-700"
                      onClick={() => {
                        toast.success("Posted to TikTok (dummy)");
                        console.log("[dummy] TikTok script payload:", editableTikTokScript);
                      }}
                    >
                      <Send className="w-4 h-4 mr-2" />
                      Post
                    </Button>
                  </div>
                </div>
                <div className="bg-slate-50 rounded-xl p-4 space-y-2">
                  <textarea
                    className="w-full min-h-[140px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-sans text-slate-800 resize-y focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    value={editableTikTokScript}
                    onChange={(e) => setEditableTikTokScript(e.target.value)}
                  />
                  <p className="text-[11px] text-slate-500">
                    Edit before generating. Primary: animated explainer below. Tavus talking-head is optional.
                  </p>
                </div>
                <AnimatedVideoPanel
                  script={editableTikTokScript}
                  audience={AUDIENCE_LABELS[audience] ?? audience}
                />
                <details className="mt-3 rounded-xl border border-slate-200 bg-slate-50/80">
                  <summary className="cursor-pointer px-4 py-2 text-xs font-medium text-slate-600">
                    Optional: talking-head video (Tavus — uses human replica)
                  </summary>
                  <div className="px-2 pb-2">
                    <TavusVideoPanel script={editableTikTokScript} />
                  </div>
                </details>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="comments">
            <Card className="border-0 shadow-sm rounded-2xl">
              <CardContent className="p-6">
                <h3 className="font-semibold mb-1">Comment ideas</h3>
                <div className="space-y-3 mt-4">
                  {bundle.remix.comments.map((comment, idx) => (
                    <div key={idx} className="bg-slate-50 rounded-xl p-4 flex gap-4">
                      <p className="flex-1 text-slate-700">{comment}</p>
                      <Button variant="outline" size="sm" className="rounded-xl shrink-0" onClick={() => onCopy(comment, `comment-${idx}`)}>
                        {copiedIndex === `comment-${idx}` ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="hashtags">
            <div className="space-y-4">
              {(
                [
                  ["LinkedIn", bundle.remix.hashtags.linkedin, "hashtags-li"],
                  ["TikTok", bundle.remix.hashtags.tiktok, "hashtags-tt"],
                ] as const
              ).map(([name, tags, id]) => (
                <Card key={id} className="border-0 shadow-sm rounded-2xl">
                  <CardContent className="p-6 flex justify-between gap-4">
                    <div>
                      <h3 className="font-semibold mb-2">{name}</h3>
                      <div className="bg-slate-50 rounded-xl p-4">
                        <p className="text-slate-700">{tags}</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" className="rounded-xl shrink-0" onClick={() => onCopy(tags, id)}>
                      {copiedIndex === id ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </section>
    </div>
  );
}
