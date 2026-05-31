import { Link } from "react-router";
import { 
  TrendingUp, 
  Target, 
  Zap, 
  ArrowRight,
  Eye,
  ThumbsUp,
  MessageSquare
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";

const topOpportunities = [
  {
    topic: "Resume screening is becoming outdated",
    priority: "High",
    engagement: "High fit",
    platforms: ["LinkedIn"],
  },
  {
    topic: "Candidates are tired of applying and never hearing back",
    priority: "Medium",
    engagement: "Strong angle",
    platforms: ["TikTok"],
  },
  {
    topic: "Resumes tell you what candidates claim. Interviews show what they can do",
    priority: "High",
    engagement: "High fit",
    platforms: ["LinkedIn"],
  },
];

const activeExperiments = [
  {
    name: "Bold hiring posts vs feature posts",
    platform: "LinkedIn",
    status: "Completed",
    progress: 100,
    winner: "Variant C — Contrarian (4 leads)",
  },
  {
    name: "TikTok: ghosting story vs tips list",
    platform: "TikTok",
    status: "Running",
    progress: 45,
    winner: "Analyzing...",
  },
];

const recentHooks = [
  {
    text: "Stop shortlisting candidates only by resume.",
    platform: "LinkedIn",
    engagement: "12.3K",
    saves: "856",
  },
  {
    text: "A recruiter spent 6 hours screening resumes. AI reduced it to minutes.",
    platform: "LinkedIn",
    engagement: "8.9K",
    saves: "623",
  },
  {
    text: "Hiring is broken, and resumes are part of the problem.",
    platform: "TikTok",
    engagement: "45.2K",
    saves: "2.1K",
  },
];

export function Dashboard() {
  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-semibold mb-2">Talr Growth Agent</h1>
        <p className="text-slate-600">
          Hiring marketing for LinkedIn and TikTok — discover, create, learn from the market
        </p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <Link to="/content">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer border-0 shadow-sm rounded-2xl col-span-2">
            <CardContent className="p-6">
              <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center mb-4">
                <Zap className="w-5 h-5 text-indigo-600" />
              </div>
              <h3 className="font-semibold mb-1">Create Content</h3>
              <p className="text-sm text-slate-600">
                Discover topics, generate hooks, and remix into posts & scripts
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link to="/experiments">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer border-0 shadow-sm rounded-2xl">
            <CardContent className="p-6">
              <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center mb-4">
                <TrendingUp className="w-5 h-5 text-amber-600" />
              </div>
              <h3 className="font-semibold mb-1">Track Experiments</h3>
              <p className="text-sm text-slate-600">Measure and learn</p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-2 gap-6">
        {/* Top Opportunities */}
        <Card className="border-0 shadow-sm rounded-2xl">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Target className="w-5 h-5 text-indigo-600" />
                Top Opportunities
              </span>
              <Link to="/content">
                <Button variant="ghost" size="sm" className="text-indigo-600 hover:text-indigo-700">
                  Create content <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {topOpportunities.map((opp, idx) => (
              <div key={idx} className="p-4 bg-slate-50 rounded-xl">
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-semibold">{opp.topic}</h4>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      opp.priority === "High"
                        ? "bg-red-100 text-red-700"
                        : "bg-yellow-100 text-yellow-700"
                    }`}
                  >
                    {opp.priority}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-emerald-600 font-medium">{opp.engagement} engagement</span>
                  <span className="text-slate-500">
                    {opp.platforms.join(", ")}
                  </span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Active Experiments */}
        <Card className="border-0 shadow-sm rounded-2xl">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-indigo-600" />
                Active Experiments
              </span>
              <Link to="/experiments">
                <Button variant="ghost" size="sm" className="text-indigo-600 hover:text-indigo-700">
                  View all <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {activeExperiments.map((exp, idx) => (
              <div key={idx} className="p-4 bg-slate-50 rounded-xl">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="font-semibold mb-1">{exp.name}</h4>
                    <p className="text-sm text-slate-600">{exp.platform}</p>
                  </div>
                  <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium">
                    {exp.status}
                  </span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">Progress</span>
                    <span className="font-medium">{exp.progress}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2">
                    <div
                      className="bg-indigo-600 h-2 rounded-full"
                      style={{ width: `${exp.progress}%` }}
                    />
                  </div>
                  <p className="text-sm font-medium text-indigo-600">{exp.winner}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Recent Hook Performance */}
        <Card className="border-0 shadow-sm rounded-2xl col-span-2">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-indigo-600" />
                Recent Hook Performance
              </span>
              <Link to="/content">
                <Button variant="ghost" size="sm" className="text-indigo-600 hover:text-indigo-700">
                  Create content <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentHooks.map((hook, idx) => (
                <div key={idx} className="p-4 bg-slate-50 rounded-xl">
                  <div className="flex items-start gap-4">
                    <div className="flex-1">
                      <p className="font-medium mb-3">{hook.text}</p>
                      <div className="flex items-center gap-6 text-sm">
                        <span className="px-2.5 py-1 bg-white rounded-lg text-slate-600 font-medium">
                          {hook.platform}
                        </span>
                        <span className="flex items-center gap-1.5 text-slate-600">
                          <Eye className="w-4 h-4" />
                          {hook.engagement}
                        </span>
                        <span className="flex items-center gap-1.5 text-slate-600">
                          <ThumbsUp className="w-4 h-4" />
                          {hook.saves}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
