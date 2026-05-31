import { useState, useMemo } from "react";
import { Plus, FlaskConical, Trophy, Lightbulb } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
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

type VariantMetrics = {
  id: "A" | "B" | "C";
  label: string;
  style: string;
  copy: string;
  views: number;
  likes: number;
  comments: number;
  leads: number;
};

type Experiment = {
  id: number;
  name: string;
  hypothesis: string;
  platform: string;
  duration: string;
  status: "Running" | "Completed";
  variants: VariantMetrics[];
};

const FLAGSHIP_EXPERIMENT: Experiment = {
  id: 1,
  name: "Bold hiring posts vs feature posts",
  hypothesis: "Bold hiring posts perform better than feature posts",
  platform: "LinkedIn",
  duration: "1 week",
  status: "Completed",
  variants: [
    {
      id: "A",
      label: "Variant A",
      style: "Product-focused",
      copy: "Talr.ai has AI Interview functionality for companies.",
      views: 500,
      likes: 10,
      comments: 1,
      leads: 0,
    },
    {
      id: "B",
      label: "Variant B",
      style: "Problem-focused",
      copy: "Companies waste hours interviewing candidates who are not ready.",
      views: 1800,
      likes: 45,
      comments: 8,
      leads: 2,
    },
    {
      id: "C",
      label: "Variant C",
      style: "Contrarian",
      copy: "Resume screening is not hiring. It is filtering based on claims.",
      views: 2500,
      likes: 70,
      comments: 14,
      leads: 4,
    },
  ],
};

const OTHER_EXPERIMENTS: Experiment[] = [
  {
    id: 2,
    name: "TikTok: ghosting story vs tips list",
    hypothesis: "Emotional candidate stories outperform tip lists on TikTok",
    platform: "TikTok",
    duration: "1 week",
    status: "Running",
    variants: [
      {
        id: "A",
        label: "Variant A",
        style: "Story",
        copy: "I applied to 80 jobs and heard back from 3...",
        views: 12000,
        likes: 890,
        comments: 124,
        leads: 1,
      },
      {
        id: "B",
        label: "Variant B",
        style: "Listicle",
        copy: "3 things recruiters wish candidates knew",
        views: 8500,
        likes: 420,
        comments: 38,
        leads: 0,
      },
      {
        id: "C",
        label: "Variant C",
        style: "Contrarian",
        copy: "Your resume is not your job application anymore",
        views: 15200,
        likes: 1100,
        comments: 201,
        leads: 3,
      },
    ],
  },
];

function scoreVariant(v: VariantMetrics) {
  return v.leads * 100 + v.comments * 5 + v.likes * 2 + v.views * 0.01;
}

function computeConclusion(variants: VariantMetrics[]): {
  winner: VariantMetrics;
  message: string;
} {
  const sorted = [...variants].sort((a, b) => scoreVariant(b) - scoreVariant(a));
  const winner = sorted[0];
  const isContrarian = winner.style === "Contrarian";
  const message = isContrarian
    ? `${winner.style} posts (${winner.id}) are performing best. Create more content around "resume-first hiring is broken."`
    : `${winner.style} posts (${winner.id}) are performing best. Double down on this angle for ${winner.leads > 0 ? "leads" : "engagement"}.`;
  return { winner, message };
}

const HIRING_LEARNINGS = [
  {
    title: "Contrarian posts are performing best",
    insight:
      "Variant C (resume screening is not hiring) beat product and problem posts on leads and comments.",
    application:
      'Create more content around "resume-first hiring is broken" and skills-based evaluation.',
    impact: "High",
  },
  {
    title: "Problem-focused beats product-focused on LinkedIn",
    insight:
      "Posts that lead with wasted recruiter time earned 3.6x views vs feature-first copy.",
    application:
      "Open with hiring pain before mentioning Talr AI Interview.",
    impact: "High",
  },
  {
    title: "Emotional TikTok topics drive comments",
    insight: "Candidate ghosting and apply fatigue outperform generic HR tips.",
    application: "Use short emotional hooks for job seeker audiences on TikTok.",
    impact: "Medium",
  },
];

const CHART_COLORS = ["#94a3b8", "#6366f1", "#10b981"];

export function Experiments() {
  const [experiments, setExperiments] = useState<Experiment[]>([
    FLAGSHIP_EXPERIMENT,
    ...OTHER_EXPERIMENTS,
  ]);
  const [selectedId, setSelectedId] = useState(1);
  const [newExperimentDialogOpen, setNewExperimentDialogOpen] = useState(false);
  const [addLearningDialogOpen, setAddLearningDialogOpen] = useState(false);

  const [newHypothesis, setNewHypothesis] = useState("");
  const [newPlatform, setNewPlatform] = useState("linkedin");
  const [newDuration, setNewDuration] = useState("1week");
  const [learningTitle, setLearningTitle] = useState("");
  const [learningInsight, setLearningInsight] = useState("");
  const [extraLearnings, setExtraLearnings] = useState<typeof HIRING_LEARNINGS>([]);

  const [metricInputs, setMetricInputs] = useState<
    Record<"A" | "B" | "C", { views: string; likes: string; comments: string; leads: string }>
  >({
    A: { views: "", likes: "", comments: "", leads: "" },
    B: { views: "", likes: "", comments: "", leads: "" },
    C: { views: "", likes: "", comments: "", leads: "" },
  });

  const selectedExperiment = experiments.find((e) => e.id === selectedId) ?? experiments[0];

  const conclusion = useMemo(
    () => computeConclusion(selectedExperiment.variants),
    [selectedExperiment]
  );

  const chartData = selectedExperiment.variants.map((v) => ({
    name: `Variant ${v.id}`,
    leads: v.leads,
    comments: v.comments,
    likes: v.likes,
  }));

  const handleNewExperiment = () => {
    if (!newHypothesis.trim()) {
      toast.error("Enter a hypothesis");
      return;
    }
    const durationLabel =
      newDuration === "1week"
        ? "1 week"
        : newDuration === "2weeks"
          ? "2 weeks"
          : "1 month";
    const exp: Experiment = {
      id: Date.now(),
      name: newHypothesis.slice(0, 48) + (newHypothesis.length > 48 ? "…" : ""),
      hypothesis: newHypothesis,
      platform: newPlatform === "tiktok" ? "TikTok" : "LinkedIn",
      duration: durationLabel,
      status: "Running",
      variants: [
        {
          id: "A",
          label: "Variant A",
          style: "Product-focused",
          copy: "Talr.ai feature announcement post.",
          views: 0,
          likes: 0,
          comments: 0,
          leads: 0,
        },
        {
          id: "B",
          label: "Variant B",
          style: "Problem-focused",
          copy: "Hiring pain point post.",
          views: 0,
          likes: 0,
          comments: 0,
          leads: 0,
        },
        {
          id: "C",
          label: "Variant C",
          style: "Contrarian",
          copy: "Contrarian hiring take post.",
          views: 0,
          likes: 0,
          comments: 0,
          leads: 0,
        },
      ],
    };
    setExperiments((prev) => [...prev, exp]);
    setSelectedId(exp.id);
    setNewExperimentDialogOpen(false);
    setNewHypothesis("");
    toast.success("Experiment created with 3 post variants");
  };

  const handleUpdateMetrics = () => {
    const hasAny = (["A", "B", "C"] as const).some(
      (id) =>
        metricInputs[id].views ||
        metricInputs[id].likes ||
        metricInputs[id].comments ||
        metricInputs[id].leads
    );
    if (!hasAny) {
      toast.error("Enter metrics for at least one variant");
      return;
    }

    setExperiments((prev) =>
      prev.map((exp) => {
        if (exp.id !== selectedId) return exp;
        return {
          ...exp,
          status: "Completed" as const,
          variants: exp.variants.map((v) => {
            const input = metricInputs[v.id];
            return {
              ...v,
              views: input.views ? Number(input.views) : v.views,
              likes: input.likes ? Number(input.likes) : v.likes,
              comments: input.comments ? Number(input.comments) : v.comments,
              leads: input.leads ? Number(input.leads) : v.leads,
            };
          }),
        };
      })
    );

    setMetricInputs({
      A: { views: "", likes: "", comments: "", leads: "" },
      B: { views: "", likes: "", comments: "", leads: "" },
      C: { views: "", likes: "", comments: "", leads: "" },
    });
    toast.success("Metrics saved — see system conclusion below");
  };

  const handleAddLearning = () => {
    if (!learningTitle.trim() || !learningInsight.trim()) {
      toast.error("Enter title and insight");
      return;
    }
    setExtraLearnings((prev) => [
      ...prev,
      {
        title: learningTitle,
        insight: learningInsight,
        application: "Apply on next Create content cycle.",
        impact: "Medium",
      },
    ]);
    setAddLearningDialogOpen(false);
    setLearningTitle("");
    setLearningInsight("");
    toast.success("Learning added");
  };

  const allLearnings = [...HIRING_LEARNINGS, ...extraLearnings];

  return (
    <div className="p-8">
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-semibold mb-2">Marketing Experiment Engine</h1>
          <p className="text-slate-600">
            Run small tests, enter real performance, learn what drives engagement and leads
          </p>
        </div>
        <Button
          className="bg-indigo-600 hover:bg-indigo-700 rounded-xl"
          onClick={() => setNewExperimentDialogOpen(true)}
        >
          <Plus className="w-4 h-4 mr-2" />
          New experiment
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        {experiments.map((exp) => (
          <Card
            key={exp.id}
            className={`border-0 shadow-sm rounded-2xl cursor-pointer transition-all ${
              selectedId === exp.id ? "ring-2 ring-indigo-600" : "hover:shadow-md"
            }`}
            onClick={() => setSelectedId(exp.id)}
          >
            <CardContent className="p-5">
              <div className="flex justify-between mb-2">
                <h3 className="font-semibold text-sm">{exp.name}</h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                    exp.status === "Running"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {exp.status}
                </span>
              </div>
              <p className="text-xs text-slate-600 mb-1">{exp.hypothesis}</p>
              <p className="text-xs text-slate-500">
                {exp.platform} · {exp.duration} · 3 variants
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-0 shadow-sm rounded-2xl mb-8 bg-indigo-50">
        <CardContent className="p-6">
          <div className="flex items-start gap-3">
            <FlaskConical className="w-6 h-6 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-indigo-600 uppercase mb-1">
                Active experiment
              </p>
              <h3 className="font-semibold text-lg mb-1">{selectedExperiment.hypothesis}</h3>
              <p className="text-sm text-slate-600">
                {selectedExperiment.platform} · {selectedExperiment.duration} · 3 post variants
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm rounded-2xl mb-8">
        <CardHeader>
          <CardTitle>Post variants</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {selectedExperiment.variants.map((variant) => {
            const isWinner = conclusion.winner.id === variant.id;
            return (
              <div
                key={variant.id}
                className={`p-4 rounded-xl border ${
                  isWinner ? "border-emerald-300 bg-emerald-50" : "border-slate-100 bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <span className="font-semibold">{variant.label}</span>
                    <span className="ml-2 text-xs px-2 py-0.5 bg-white rounded-lg text-slate-600">
                      {variant.style}
                    </span>
                  </div>
                  {isWinner && (
                    <span className="flex items-center gap-1 text-xs font-medium text-emerald-700">
                      <Trophy className="w-3.5 h-3.5" />
                      Leading
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-700 italic mb-3">&ldquo;{variant.copy}&rdquo;</p>
                <div className="grid grid-cols-4 gap-3 text-center">
                  <div className="bg-white rounded-lg p-2">
                    <p className="text-xs text-slate-500">Views</p>
                    <p className="font-semibold">{variant.views.toLocaleString()}</p>
                  </div>
                  <div className="bg-white rounded-lg p-2">
                    <p className="text-xs text-slate-500">Likes</p>
                    <p className="font-semibold">{variant.likes.toLocaleString()}</p>
                  </div>
                  <div className="bg-white rounded-lg p-2">
                    <p className="text-xs text-slate-500">Comments</p>
                    <p className="font-semibold">{variant.comments.toLocaleString()}</p>
                  </div>
                  <div className="bg-white rounded-lg p-2">
                    <p className="text-xs text-slate-500">Leads</p>
                    <p className="font-semibold text-indigo-600">{variant.leads}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <Card className="border-0 shadow-sm rounded-2xl">
          <CardHeader>
            <CardTitle>Performance comparison</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" stroke="#64748b" style={{ fontSize: 12 }} />
                <YAxis stroke="#64748b" style={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="leads" name="Leads" radius={[6, 6, 0, 0]}>
                  {chartData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm rounded-2xl border-emerald-200 bg-emerald-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-emerald-600" />
              System conclusion
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-slate-800 font-medium leading-relaxed">{conclusion.message}</p>
            <p className="text-sm text-slate-600 mt-3">
              Winner: <strong>Variant {conclusion.winner.id}</strong> ({conclusion.winner.style}) —{" "}
              {conclusion.winner.leads} leads, {conclusion.winner.comments} comments,{" "}
              {conclusion.winner.views.toLocaleString()} views
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-sm rounded-2xl mb-8">
        <CardHeader>
          <CardTitle>Enter performance after posting</CardTitle>
          <p className="text-sm text-slate-600 font-normal">
            Record Views, Likes, Comments, and Leads for each variant
          </p>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Variant</TableHead>
                <TableHead>Views</TableHead>
                <TableHead>Likes</TableHead>
                <TableHead>Comments</TableHead>
                <TableHead>Leads</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(["A", "B", "C"] as const).map((id) => (
                <TableRow key={id}>
                  <TableCell className="font-medium">Variant {id}</TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      placeholder="0"
                      className="rounded-xl h-9"
                      value={metricInputs[id].views}
                      onChange={(e) =>
                        setMetricInputs((prev) => ({
                          ...prev,
                          [id]: { ...prev[id], views: e.target.value },
                        }))
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      placeholder="0"
                      className="rounded-xl h-9"
                      value={metricInputs[id].likes}
                      onChange={(e) =>
                        setMetricInputs((prev) => ({
                          ...prev,
                          [id]: { ...prev[id], likes: e.target.value },
                        }))
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      placeholder="0"
                      className="rounded-xl h-9"
                      value={metricInputs[id].comments}
                      onChange={(e) =>
                        setMetricInputs((prev) => ({
                          ...prev,
                          [id]: { ...prev[id], comments: e.target.value },
                        }))
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      placeholder="0"
                      className="rounded-xl h-9"
                      value={metricInputs[id].leads}
                      onChange={(e) =>
                        setMetricInputs((prev) => ({
                          ...prev,
                          [id]: { ...prev[id], leads: e.target.value },
                        }))
                      }
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="flex justify-end mt-4">
            <Button
              className="bg-indigo-600 hover:bg-indigo-700 rounded-xl"
              onClick={handleUpdateMetrics}
            >
              Save metrics & update conclusion
            </Button>
          </div>

          <div className="mt-6 overflow-x-auto">
            <p className="text-sm font-semibold text-slate-700 mb-2">Results snapshot</p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Variant</TableHead>
                  <TableHead>Views</TableHead>
                  <TableHead>Likes</TableHead>
                  <TableHead>Comments</TableHead>
                  <TableHead>Leads</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {selectedExperiment.variants.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="font-medium">{v.id}</TableCell>
                    <TableCell>{v.views.toLocaleString()}</TableCell>
                    <TableCell>{v.likes}</TableCell>
                    <TableCell>{v.comments}</TableCell>
                    <TableCell className="font-semibold text-indigo-600">{v.leads}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm rounded-2xl">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Key learnings</span>
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl"
              onClick={() => setAddLearningDialogOpen(true)}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add learning
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {allLearnings.map((learning, idx) => (
            <div key={idx} className="p-5 bg-slate-50 rounded-xl">
              <div className="flex justify-between mb-2">
                <h4 className="font-semibold">{learning.title}</h4>
                <span className="text-xs px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full">
                  {learning.impact} impact
                </span>
              </div>
              <p className="text-sm text-slate-700 mb-2">{learning.insight}</p>
              <p className="text-sm text-indigo-700 bg-indigo-50 p-3 rounded-lg">
                {learning.application}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Dialog open={newExperimentDialogOpen} onOpenChange={setNewExperimentDialogOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>Create experiment</DialogTitle>
            <DialogDescription>
              Hypothesis, platform, duration, and 3 post variants (product / problem / contrarian)
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="block text-sm font-medium mb-2">Hypothesis</label>
              <Input
                placeholder="Bold hiring posts perform better than feature posts"
                className="rounded-xl"
                value={newHypothesis}
                onChange={(e) => setNewHypothesis(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Platform</label>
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
            <div>
              <label className="block text-sm font-medium mb-2">Duration</label>
              <Select value={newDuration} onValueChange={setNewDuration}>
                <SelectTrigger className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1week">1 week</SelectItem>
                  <SelectItem value="2weeks">2 weeks</SelectItem>
                  <SelectItem value="1month">1 month</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewExperimentDialogOpen(false)} className="rounded-xl">
              Cancel
            </Button>
            <Button onClick={handleNewExperiment} className="bg-indigo-600 hover:bg-indigo-700 rounded-xl">
              Create experiment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={addLearningDialogOpen} onOpenChange={setAddLearningDialogOpen}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>Add learning</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <Input
              placeholder="Learning title"
              className="rounded-xl"
              value={learningTitle}
              onChange={(e) => setLearningTitle(e.target.value)}
            />
            <Input
              placeholder="What did you discover?"
              className="rounded-xl"
              value={learningInsight}
              onChange={(e) => setLearningInsight(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button onClick={handleAddLearning} className="bg-indigo-600 hover:bg-indigo-700 rounded-xl">
              Add
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
