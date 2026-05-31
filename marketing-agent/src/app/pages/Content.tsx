import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import { Sparkles, Compass, PenLine } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { CreateOutputSections } from "../components/CreateOutputSections";
import { OpportunityPostingInsight } from "../components/OpportunityPostingInsight";
import {
  type ContentOpportunity,
  type ContentBundle,
  getMockOpportunities,
  getContentBundle,
  FEATURE_LABELS,
  AUDIENCE_LABELS,
  platformToValue,
  suggestToneFromFormat,
} from "../data/contentMockData";
import {
  generateContentWithGroq,
  isGroqConfigured,
} from "../services/groqGenerate";

export function Content() {
  const [searchParams] = useSearchParams();
  const createSectionRef = useRef<HTMLDivElement>(null);

  const [feature, setFeature] = useState("");
  const [audience, setAudience] = useState("");
  const [goal, setGoal] = useState("");
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [showDiscoverResults, setShowDiscoverResults] = useState(false);
  const [opportunities, setOpportunities] = useState<ContentOpportunity[]>([]);
  const [selectedOppIndex, setSelectedOppIndex] = useState<number | null>(null);

  const [showCreateSection, setShowCreateSection] = useState(false);
  const [sourceIdea, setSourceIdea] = useState("");
  const [platform, setPlatform] = useState("");
  const [tone, setTone] = useState("");
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showGenerated, setShowGenerated] = useState(false);
  const [bundle, setBundle] = useState<ContentBundle | null>(null);
  const [selectedHook, setSelectedHook] = useState<string | null>(null);

  const scrollToCreate = () => {
    setTimeout(() => {
      createSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  useEffect(() => {
    const idea = searchParams.get("idea");
    const topicParam = searchParams.get("topic");
    const audienceParam = searchParams.get("audience");
    const fromRadar = searchParams.get("from") === "radar";

    if (topicParam) setFeature(topicParam);
    if (audienceParam) setAudience(audienceParam);
    if (idea) {
      setSourceIdea(idea);
      setShowCreateSection(true);
      if (fromRadar) {
        toast.info("From Radar — edit your idea below, then generate hooks and full content.");
        setTimeout(() => scrollToCreate(), 300);
      }
    }
  }, [searchParams]);

  const discoverFormComplete = Boolean(feature && audience && goal.trim());
  const createFormComplete =
    sourceIdea.trim() && feature && audience && platform && tone;

  const handleDiscover = () => {
    if (!discoverFormComplete) return;
    setIsDiscovering(true);
    setShowDiscoverResults(false);
    setShowGenerated(false);
    setSelectedOppIndex(null);
    toast.loading("Finding content opportunities for Talr...");

    setTimeout(() => {
      const results = getMockOpportunities(feature);
      setOpportunities(results);
      setShowDiscoverResults(true);
      setShowCreateSection(true);
      setIsDiscovering(false);
      toast.dismiss();
      toast.success(
        `Found ${results.length} opportunities — pick one below or enter your own idea in Step 2`
      );
    }, 1500);
  };

  const handleUseOpportunity = (opp: ContentOpportunity, index: number) => {
    setSelectedOppIndex(index);
    setSourceIdea(`${opp.topic}\n\nAngle: ${opp.angle}`);
    setPlatform(platformToValue(opp.bestPlatform));
    setTone(suggestToneFromFormat(opp.suggestedFormat, opp.bestPlatform));
    setShowCreateSection(true);
    setShowGenerated(false);
    setSelectedHook(null);
    if (opp.postingRecommendation === "skip") {
      toast.warning(
        "This topic overlaps recent posts — review publishing history and consider a new angle before generating."
      );
    } else {
      toast.success("Topic loaded — tone suggested from format. Click Generate content.");
    }
    scrollToCreate();
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(id);
    setTimeout(() => setCopiedIndex(null), 2000);
    toast.success("Copied to clipboard");
  };

  const handleGenerate = async () => {
    if (!createFormComplete) return;
    setIsGenerating(true);
    setShowGenerated(false);
    setSelectedHook(null);

    const selectedOpp =
      selectedOppIndex != null ? opportunities[selectedOppIndex] : undefined;
    const postingContext = selectedOpp?.postingRationale
      ? `${selectedOpp.postingRecommendation ?? "ok"}: ${selectedOpp.postingRationale}`
      : undefined;

    const useGroq = isGroqConfigured();
    toast.loading(
      useGroq
        ? "Generating with Groq AI..."
        : "Generating hooks and remixed content..."
    );

    try {
      const result = await generateContentWithGroq({
        feature,
        audience,
        goal: goal.trim(),
        sourceIdea: sourceIdea.trim(),
        platform,
        tone,
        postingContext,
        whyUseful: selectedOpp?.whyUseful,
      });
      setBundle(result);
      setShowGenerated(true);
      toast.dismiss();
      toast.success(
        useGroq
          ? `AI-generated hooks + remix for ${FEATURE_LABELS[feature] ?? feature}!`
          : `Created hooks + 5 formats (mock — add VITE_GROQ_API_KEY for AI)`
      );
    } catch (err) {
      toast.dismiss();
      const message = err instanceof Error ? err.message : "Generation failed";
      if (useGroq) {
        setBundle(getContentBundle(feature, audience));
        setShowGenerated(true);
        toast.warning("Groq failed — showing built-in mock content instead.");
        console.error(message);
      } else {
        toast.error(`Generation failed: ${message.slice(0, 120)}`);
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const applySelectedHook = () => {
    if (!bundle || !selectedHook) return;

    const replaceFirstParagraph = (post: string) => {
      const parts = post.split(/\n{2,}/);
      if (parts.length <= 1) return selectedHook;
      return `${selectedHook}\n\n${parts.slice(1).join("\n\n")}`;
    };

    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        remix: {
          ...prev.remix,
          linkedinPost: replaceFirstParagraph(prev.remix.linkedinPost),
          // For this mock, we simply place the chosen hook at the top.
          tiktokScript: `${selectedHook}\n\n${prev.remix.tiktokScript}`,
        },
      };
    });

    toast.success("Applied selected hook to remixed content");
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold mb-2">Create Content</h1>
        <p className="text-slate-600">
          Step 1: find angles. Step 2: generate opening lines and full posts together
          — hooks are not turned into posts; both come from the same idea.
        </p>
      </div>

      {/* Step 1: Discover */}
      <div className="mb-2 flex items-center gap-2">
        <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-sm font-semibold">
          1
        </div>
        <div>
          <h2 className="text-lg font-semibold">Discover opportunities</h2>
          <p className="text-sm text-slate-500">What should Talr talk about today?</p>
        </div>
      </div>

      <Card className="border-0 shadow-sm rounded-2xl mb-8">
        <CardContent className="p-6">
          <div className="grid grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2 text-slate-700">
                Talr feature
              </label>
              <Select value={feature} onValueChange={setFeature}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="Select feature" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ai-interview">AI Interview</SelectItem>
                  <SelectItem value="resume-parsing">Resume parsing</SelectItem>
                  <SelectItem value="candidate-matching">Candidate matching</SelectItem>
                  <SelectItem value="job-posting">Job posting</SelectItem>
                  <SelectItem value="professional-profile">Professional profile</SelectItem>
                  <SelectItem value="company-dashboard">Company dashboard</SelectItem>
                  <SelectItem value="agency-workflow">Agency workflow</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-slate-700">
                Target audience
              </label>
              <Select value={audience} onValueChange={setAudience}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="Select audience" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recruiters">Recruiters</SelectItem>
                  <SelectItem value="companies">Companies</SelectItem>
                  <SelectItem value="job-seekers">Job seekers</SelectItem>
                  <SelectItem value="agencies">Agencies</SelectItem>
                  <SelectItem value="hiring-managers">Hiring managers</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-slate-700">
                Marketing goal
              </label>
              <Input
                placeholder="e.g., Increase interest in Talr"
                className="rounded-xl"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button
                className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                onClick={handleDiscover}
                disabled={isDiscovering || !discoverFormComplete}
              >
                <Sparkles className="w-4 h-4 mr-2" />
                {isDiscovering ? "Discovering..." : "Discover opportunities"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {!showDiscoverResults && !isDiscovering && (
        <Card className="border-0 shadow-sm rounded-2xl border-dashed mb-12">
          <CardContent className="p-10 text-center">
            <Compass className="w-10 h-10 text-indigo-600 mx-auto mb-3" />
            <p className="text-slate-600 max-w-md mx-auto">
              Start with feature, audience, and goal to find strong topics and angles.
            </p>
          </CardContent>
        </Card>
      )}

      {isDiscovering && (
        <div className="space-y-4 mb-12">
          {[1, 2, 3].map((n) => (
            <Card key={n} className="border-0 shadow-sm rounded-2xl animate-pulse">
              <CardContent className="p-6 h-20" />
            </Card>
          ))}
        </div>
      )}

      {showDiscoverResults && !isDiscovering && (
        <div className="space-y-4 mb-6">
          <p className="text-sm text-slate-600 text-center max-w-2xl mx-auto">
            Topics with prior posts show what you published before and why it still makes
            sense to post now. Pick one to load Step 2, or scroll down for your own idea.
          </p>
          {opportunities.map((opp, idx) => (
            <Card
              key={idx}
              className={`border-0 shadow-sm rounded-2xl transition-shadow ${
                selectedOppIndex === idx ? "ring-2 ring-indigo-600" : "hover:shadow-md"
              }`}
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <p className="text-sm font-medium text-indigo-600">
                    Topic Opportunity {idx + 1}
                  </p>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      opp.priority === "High"
                        ? "bg-red-100 text-red-700"
                        : opp.priority === "Medium"
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {opp.priority} Priority
                  </span>
                </div>
                <h3 className="text-lg font-semibold mb-4">{opp.topic}</h3>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <h4 className="text-xs font-semibold text-slate-500 uppercase mb-1">
                      Best platform
                    </h4>
                    <p className="font-medium">{opp.bestPlatform}</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <h4 className="text-xs font-semibold text-slate-500 uppercase mb-1">
                      Suggested format
                    </h4>
                    <p className="font-medium">{opp.suggestedFormat}</p>
                  </div>
                </div>
                <div className="space-y-3 mb-4">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-500 mb-1">Angle</h4>
                    <p className="text-slate-700">{opp.angle}</p>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-500 mb-1">Why useful</h4>
                    <p className="text-slate-700">{opp.whyUseful}</p>
                  </div>
                </div>
                <OpportunityPostingInsight opportunity={opp} />
                <Button
                  className="bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                  onClick={() => handleUseOpportunity(opp, idx)}
                >
                  Use this topic & generate content
                  <PenLine className="w-4 h-4 ml-2" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Step 2: Create */}
      {(showCreateSection || searchParams.get("idea")) && (
        <div ref={createSectionRef} className="border-t border-slate-200 pt-10">
          <div className="mb-4 flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-purple-600 text-white flex items-center justify-center text-sm font-semibold">
              2
            </div>
            <div>
              <h2 className="text-lg font-semibold">Generate hooks & remix content</h2>
              <p className="text-sm text-slate-500">
                Opening lines plus full posts — generated together from your source idea
              </p>
            </div>
          </div>

          <Card className="border-0 shadow-sm rounded-2xl mb-6 bg-purple-50/80 border border-purple-100">
            <CardContent className="p-4 text-sm text-slate-700">
              <strong className="text-purple-900">How this works:</strong> One click
              creates <em>viral hooks</em> (first lines only) and <em>remixed formats</em>{" "}
              (LinkedIn post, carousel, TikTok script, comments, hashtags).
              {isGroqConfigured() ? (
                <>
                  {" "}
                  <span className="text-emerald-700 font-medium">
                    Groq AI is enabled
                  </span>{" "}
                  for Step 2 generation; discover + publishing history stay mock.
                </>
              ) : (
                <>
                  {" "}
                  Add <code className="text-xs bg-white/80 px-1 rounded">VITE_GROQ_API_KEY</code>{" "}
                  in a local <code className="text-xs bg-white/80 px-1 rounded">.env</code> file
                  to generate with Groq (see <code className="text-xs bg-white/80 px-1 rounded">.env.example</code>
                  ).
                </>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm rounded-2xl mb-8">
            <CardContent className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2 text-slate-700">
                  Source idea
                </label>
                <Textarea
                  placeholder="Talr has launched AI Interview for companies."
                  className="rounded-xl min-h-[80px]"
                  value={sourceIdea}
                  onChange={(e) => setSourceIdea(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2 text-slate-700">
                    Platform
                  </label>
                  <Select value={platform} onValueChange={setPlatform}>
                    <SelectTrigger className="rounded-xl">
                      <SelectValue placeholder="Select platform" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="linkedin">LinkedIn</SelectItem>
                      <SelectItem value="tiktok">TikTok</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2 text-slate-700">
                    Tone
                  </label>
                  <Select value={tone} onValueChange={setTone}>
                    <SelectTrigger className="rounded-xl">
                      <SelectValue placeholder="Select tone" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bold">Bold</SelectItem>
                      <SelectItem value="professional">Professional</SelectItem>
                      <SelectItem value="casual">Casual</SelectItem>
                      <SelectItem value="educational">Educational</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button
                    className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                    onClick={handleGenerate}
                    disabled={isGenerating || !createFormComplete}
                  >
                    <Sparkles className="w-4 h-4 mr-2" />
                    {isGenerating ? "Generating..." : "Generate content"}
                  </Button>
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Feature: {FEATURE_LABELS[feature] || "—"} · Audience:{" "}
                {AUDIENCE_LABELS[audience] || audience || "—"}
                {goal.trim() ? ` · Goal: ${goal}` : ""}
              </p>
              <p className="text-xs text-indigo-600">
                {isGroqConfigured()
                  ? "Groq generates Talr-focused hooks and remix from your idea, feature, audience, and goal."
                  : "Without a Groq API key, Step 2 uses built-in mock content."}
              </p>
            </CardContent>
          </Card>

          {isGenerating && (
            <div className="space-y-4">
              {[1, 2, 3].map((n) => (
                <Card key={n} className="border-0 shadow-sm rounded-2xl animate-pulse">
                  <CardContent className="p-6 h-24" />
                </Card>
              ))}
            </div>
          )}

          {showGenerated && bundle && !isGenerating && (
            <CreateOutputSections
              bundle={bundle}
              sourceIdea={sourceIdea}
              platform={platform}
              tone={tone}
              audience={audience}
              copiedIndex={copiedIndex}
              onCopy={copyToClipboard}
              onExportCarousel={() => toast.success("Carousel exported successfully!")}
              selectedHook={selectedHook}
              onSelectHook={(hook) => setSelectedHook(hook)}
              onApplySelectedHook={applySelectedHook}
            />
          )}
        </div>
      )}
    </div>
  );
}
