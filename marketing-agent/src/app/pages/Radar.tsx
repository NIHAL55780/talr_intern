import { useState, useMemo } from "react";
import { Radar as RadarIcon, Target, Plus, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { Input } from "../components/ui/input";

type MarketSignal = {
  id: string;
  source: string;
  sourceType: string;
  topic: string;
  format: string;
  engagement: "High" | "Medium" | "Low";
  learning: string;
  competitorTopic: string;
  talrVersion: string;
  platform: "LinkedIn" | "TikTok";
};

type WatchlistEntry = {
  id: string;
  name: string;
  type: string;
  platform: string;
};

const INITIAL_SIGNALS: MarketSignal[] = [
  {
    id: "1",
    source: "HRTech company",
    sourceType: "HRTech",
    topic: "AI in hiring",
    format: "LinkedIn post",
    engagement: "High",
    learning: "Strong opinion + clear POV drives shares",
    competitorTopic: "Why recruiters ignore resumes",
    talrVersion:
      "Why companies should evaluate candidates beyond resumes",
    platform: "LinkedIn",
  },
  {
    id: "2",
    source: "Recruiter influencer",
    sourceType: "Hiring influencer",
    topic: "Candidate ghosting",
    format: "TikTok video",
    engagement: "High",
    learning: "Emotional topic + short story hook",
    competitorTopic: "Candidates never hear back after applying",
    talrVersion:
      "Hiring teams need better communication — Talr keeps candidates in the loop",
    platform: "TikTok",
  },
  {
    id: "3",
    source: "Career coach",
    sourceType: "Career coach",
    topic: "Resume tips",
    format: "Carousel",
    engagement: "Medium",
    learning: "Useful, saveable slides for job seekers",
    competitorTopic: "5 resume mistakes costing you interviews",
    talrVersion:
      "Resumes matter — but skills interviews show what candidates can actually do",
    platform: "LinkedIn",
  },
  {
    id: "4",
    source: "Recruiting startup",
    sourceType: "Recruiting startup",
    topic: "Async interviews",
    format: "LinkedIn post",
    engagement: "High",
    learning: "Product demo + time-saved metric",
    competitorTopic: "Phone screens are a bottleneck",
    talrVersion:
      "Talr AI Interview filters candidates before live recruiter calls",
    platform: "LinkedIn",
  },
  {
    id: "5",
    source: "Recruitment agency",
    sourceType: "Agency",
    topic: "Multi-client chaos",
    format: "LinkedIn post",
    engagement: "Medium",
    learning: "Relatable pain for agency audience",
    competitorTopic: "Spreadsheets don't scale placements",
    talrVersion: "Talr agency workflow — one place for clients, reqs, and candidates",
    platform: "LinkedIn",
  },
];

const INITIAL_WATCHLIST: WatchlistEntry[] = [
  { id: "w1", name: "HireVue", type: "HRTech company", platform: "LinkedIn" },
  { id: "w2", name: "@RecruiterSarah", type: "Hiring influencer", platform: "TikTok" },
  { id: "w3", name: "The Interview Guys", type: "Career coach", platform: "LinkedIn" },
  { id: "w4", name: "Greenhouse", type: "Recruiting startup", platform: "LinkedIn" },
  { id: "w5", name: "Adecco Insights", type: "Recruitment agency", platform: "LinkedIn" },
];

const SOURCE_TYPES = [
  "Recruiting startup",
  "HRTech company",
  "Hiring influencer",
  "Career coach",
  "Recruitment agency",
];

function engagementClass(level: string) {
  if (level === "High") return "bg-emerald-100 text-emerald-700";
  if (level === "Medium") return "bg-yellow-100 text-yellow-700";
  return "bg-slate-100 text-slate-700";
}

export function Radar() {
  const navigate = useNavigate();
  const [platformFilter, setPlatformFilter] = useState("all");
  const signals = INITIAL_SIGNALS;
  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>(INITIAL_WATCHLIST);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newType, setNewType] = useState("");
  const [newPlatform, setNewPlatform] = useState("linkedin");

  const filteredSignals = useMemo(
    () =>
      signals.filter(
        (s) =>
          platformFilter === "all" ||
          s.platform.toLowerCase() === platformFilter
      ),
    [signals, platformFilter]
  );

  const handleAddSource = () => {
    if (!newName.trim() || !newType) {
      toast.error("Enter a name and source type");
      return;
    }
    const entry: WatchlistEntry = {
      id: `w-${Date.now()}`,
      name: newName.trim(),
      type: newType,
      platform: newPlatform === "tiktok" ? "TikTok" : "LinkedIn",
    };
    setWatchlist((prev) => [...prev, entry]);
    setAddDialogOpen(false);
    setNewName("");
    setNewType("");
    toast.success(`Added ${entry.name} to watchlist`);
  };

  const handleCreateFromSignal = (signal: MarketSignal) => {
    const params = new URLSearchParams({
      idea: signal.talrVersion,
      topic: "ai-interview",
      from: "radar",
    });
    navigate(`/content?${params.toString()}`);
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-semibold mb-2">Competitor Signal Radar</h1>
        <p className="text-slate-600">
          Watch hiring market content — learn what works, then adapt it for Talr
          (never copy competitors)
        </p>
      </div>

      <Card className="border-0 shadow-sm rounded-2xl mb-8">
        <CardContent className="p-6">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2 text-slate-700">
                Platform filter
              </label>
              <Select value={platformFilter} onValueChange={setPlatformFilter}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All platforms</SelectItem>
                  <SelectItem value="linkedin">LinkedIn</SelectItem>
                  <SelectItem value="tiktok">TikTok</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 flex items-end">
              <Button
                className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                onClick={() => setAddDialogOpen(true)}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add competitor or influencer
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm rounded-2xl mb-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RadarIcon className="w-5 h-5 text-indigo-600" />
            Market signals
          </CardTitle>
          <p className="text-sm text-slate-600 font-normal">
            What is working in the market — topic, format, engagement, and why
          </p>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Source</TableHead>
                <TableHead>Topic</TableHead>
                <TableHead>Format</TableHead>
                <TableHead>Engagement</TableHead>
                <TableHead>Learning</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSignals.map((signal) => (
                <TableRow key={signal.id}>
                  <TableCell>
                    <div className="font-semibold">{signal.source}</div>
                    <div className="text-xs text-slate-500">{signal.sourceType}</div>
                  </TableCell>
                  <TableCell className="max-w-[140px]">{signal.topic}</TableCell>
                  <TableCell>
                    <span className="px-2 py-1 bg-slate-100 rounded-lg text-xs">
                      {signal.format}
                    </span>
                    <div className="text-xs text-slate-500 mt-1">{signal.platform}</div>
                  </TableCell>
                  <TableCell>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${engagementClass(signal.engagement)}`}
                    >
                      {signal.engagement}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-slate-600 max-w-[200px]">
                    {signal.learning}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-xl"
                      onClick={() => handleCreateFromSignal(signal)}
                    >
                      <Target className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm rounded-2xl mb-8">
        <CardHeader>
          <CardTitle>Talr versions of competitor topics</CardTitle>
          <p className="text-sm text-slate-600 font-normal">
            Turn market ideas into Talr-native angles — research-based creativity
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {filteredSignals.map((signal) => (
            <div
              key={`talr-${signal.id}`}
              className="p-5 bg-slate-50 rounded-2xl border border-slate-100"
            >
              <div className="grid md:grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-1">
                    Competitor topic
                  </p>
                  <p className="text-slate-800 font-medium">{signal.competitorTopic}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-indigo-600 uppercase mb-1">
                    Talr version
                  </p>
                  <p className="text-indigo-900 font-medium">{signal.talrVersion}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 text-xs text-slate-500 mb-3">
                <span>{signal.source}</span>
                <span>·</span>
                <span>{signal.format}</span>
                <span>·</span>
                <span>{signal.learning}</span>
              </div>
              <Button
                size="sm"
                className="bg-indigo-600 hover:bg-indigo-700 rounded-xl"
                onClick={() => handleCreateFromSignal(signal)}
              >
                Create content from Talr version
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm rounded-2xl">
        <CardHeader>
          <CardTitle>Watchlist</CardTitle>
          <p className="text-sm text-slate-600 font-normal">
            Recruiting startups, HRTech, hiring influencers, career coaches, agencies
          </p>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {watchlist.map((entry) => (
              <span
                key={entry.id}
                className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm"
              >
                <span className="font-medium">{entry.name}</span>
                <span className="text-slate-500 text-xs">{entry.type}</span>
                <span className="px-1.5 py-0.5 bg-slate-100 rounded text-xs">
                  {entry.platform}
                </span>
              </span>
            ))}
          </div>
        </CardContent>
      </Card>

      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>Add to watchlist</DialogTitle>
            <DialogDescription>
              Track a competitor, HRTech brand, influencer, coach, or agency
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="block text-sm font-medium mb-2">Name</label>
              <Input
                placeholder="e.g., Ashby, @HiringTips, Randstad"
                className="rounded-xl"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Source type</label>
              <Select value={newType} onValueChange={setNewType}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {SOURCE_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Primary platform</label>
              <Select value={newPlatform} onValueChange={setNewPlatform}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="linkedin">LinkedIn</SelectItem>
                  <SelectItem value="tiktok">TikTok</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)} className="rounded-xl">
              Cancel
            </Button>
            <Button onClick={handleAddSource} className="bg-indigo-600 hover:bg-indigo-700 rounded-xl">
              <Plus className="w-4 h-4 mr-2" />
              Add to watchlist
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
