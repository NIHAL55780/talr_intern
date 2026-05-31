import { AlertCircle, CheckCircle2, History, RefreshCw, Share2 } from "lucide-react";
import type {
  ContentOpportunity,
  PostingRecommendation,
} from "../data/contentMockData";

const RECOMMENDATION_CONFIG: Record<
  PostingRecommendation,
  {
    label: string;
    whyPostNowLabel: string;
    className: string;
    icon: typeof CheckCircle2;
  }
> = {
  ok: {
    label: "Good to post",
    whyPostNowLabel: "Why post now",
    className: "bg-emerald-50 text-emerald-800 border-emerald-200",
    icon: CheckCircle2,
  },
  repost: {
    label: "Repost with new angle",
    whyPostNowLabel: "Why post now (despite posting before)",
    className: "bg-blue-50 text-blue-800 border-blue-200",
    icon: RefreshCw,
  },
  new_platform: {
    label: "Try a new platform",
    whyPostNowLabel: "Why post now (new channel)",
    className: "bg-purple-50 text-purple-800 border-purple-200",
    icon: Share2,
  },
  skip: {
    label: "Consider skipping",
    whyPostNowLabel: "Why wait",
    className: "bg-amber-50 text-amber-900 border-amber-200",
    icon: AlertCircle,
  },
};

type OpportunityPostingInsightProps = {
  opportunity: ContentOpportunity;
};

export function OpportunityPostingInsight({
  opportunity,
}: OpportunityPostingInsightProps) {
  const { pastPosts, postingRecommendation, postingRationale } = opportunity;
  const hasPastPosts = Boolean(pastPosts && pastPosts.length > 0);

  const recommendation = postingRecommendation ?? "ok";
  const config = RECOMMENDATION_CONFIG[recommendation];
  const Icon = config.icon;

  return (
    <div className="mb-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
        <History className="h-4 w-4 text-slate-500" />
        {hasPastPosts ? "Similar content you posted before" : "Fresh topic (not previously posted)"}
      </div>

      {hasPastPosts ? (
        <div className="space-y-2">
          {pastPosts!.map((post, i) => (
            <div
              key={i}
              className="rounded-lg border border-slate-200 bg-white p-3 text-sm"
            >
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <span className="font-medium text-slate-800">{post.platform}</span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-500">{post.postedAt}</span>
                {post.metrics?.likes != null && (
                  <>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-500">
                      {post.metrics.likes!.toLocaleString()} reactions
                    </span>
                  </>
                )}
                {post.metrics?.views != null && post.metrics.likes == null && (
                  <>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-500">
                      {post.metrics.views!.toLocaleString()} views
                    </span>
                  </>
                )}
              </div>
              <p className="mb-1 text-xs font-medium text-slate-500">{post.topicSummary}</p>
              <p className="text-slate-700 line-clamp-2">&ldquo;{post.excerpt}&rdquo;</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-slate-600">
          You have never posted about this topic in the last 90 days on your connected channels.
        </p>
      )}

      <div className={`flex gap-3 rounded-lg border p-3 ${config.className}`}>
        <Icon className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <p className="text-sm font-semibold">{config.whyPostNowLabel}</p>
          <p className="mt-0.5 text-xs font-medium opacity-80">{config.label}</p>
          {postingRationale && (
            <p className="mt-2 text-sm opacity-90">{postingRationale}</p>
          )}
        </div>
      </div>
    </div>
  );
}
