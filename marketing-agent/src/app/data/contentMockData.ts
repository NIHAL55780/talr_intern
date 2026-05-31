export type PastPostedContent = {
  platform: string;
  postedAt: string;
  topicSummary: string;
  excerpt: string;
  metrics?: { views?: number; likes?: number };
};

export type PostingRecommendation = "skip" | "repost" | "new_platform" | "ok";

export type ContentOpportunity = {
  topicId?: string;
  topic: string;
  angle: string;
  whyUseful: string;
  bestPlatform: string;
  suggestedFormat: string;
  priority: "High" | "Medium" | "Low";
  pastPosts?: PastPostedContent[];
  postingRecommendation?: PostingRecommendation;
  postingRationale?: string;
};

type PostingInsight = {
  pastPosts: PastPostedContent[];
  postingRecommendation: PostingRecommendation;
  postingRationale: string;
};

/** Explicit mock history — shown on discover cards when topicId matches */
export const POSTING_HISTORY_BY_TOPIC_ID: Record<string, PostingInsight> = {
  "ai-resumes-vs-interviews": {
    pastPosts: [
      {
        platform: "LinkedIn",
        postedAt: "Feb 18, 2026",
        topicSummary: "Resume screening is outdated",
        excerpt:
          "Resumes tell you what candidates claim. Interviews show what they can do. Stop hiring resume-first in 2026.",
        metrics: { likes: 842 },
      },
    ],
    postingRecommendation: "repost",
    postingRationale:
      "You posted this resume-vs-interview message on LinkedIn 5 weeks ago. Post now because this opportunity uses a founder-style hook (not the same hot take), your follower base has grown since February, and many new connections never saw the original.",
  },
  "ai-resume-screening-outdated": {
    pastPosts: [
      {
        platform: "LinkedIn",
        postedAt: "Feb 18, 2026",
        topicSummary: "Resume screening is outdated",
        excerpt:
          "Resumes tell you what candidates claim. Interviews show what they can do. Stop hiring resume-first in 2026.",
        metrics: { likes: 842 },
      },
    ],
    postingRecommendation: "repost",
    postingRationale:
      "Very similar post went live in February with strong engagement. Post now only if you change the format to a contrarian hot take (as suggested) and add a new proof point — e.g. a customer quote or metric from AI Interview.",
  },
  "ai-phone-screens": {
    pastPosts: [
      {
        platform: "LinkedIn",
        postedAt: "Jan 8, 2026",
        topicSummary: "AI Interview launch",
        excerpt:
          "Talr has launched AI Interview for companies. Hiring teams need better signal before the first live call.",
        metrics: { likes: 1203 },
      },
    ],
    postingRecommendation: "new_platform",
    postingRationale:
      "You already announced AI Interview on LinkedIn. Post now on TikTok with the recruiter skit format — same product theme, new platform and audience, so you are not repeating the launch post to the same followers.",
  },
  "parse-copy-paste": {
    pastPosts: [
      {
        platform: "LinkedIn",
        postedAt: "Mar 2, 2026",
        topicSummary: "Resume parsing / PDF pain",
        excerpt:
          "Talr resume parsing turns messy PDFs into structured candidate profiles. Recruiters shouldn't be data-entry clerks.",
        metrics: { likes: 456 },
      },
    ],
    postingRecommendation: "repost",
    postingRationale:
      "You posted about PDF pain 8 weeks ago with moderate engagement. Post now with a before/after screenshot post — visual proof performs better than text-only and gives recruiters a reason to engage again.",
  },
  "parse-ats-keywords": {
    pastPosts: [
      {
        platform: "LinkedIn",
        postedAt: "Mar 2, 2026",
        topicSummary: "Resume parsing / PDF pain",
        excerpt:
          "Talr resume parsing turns messy PDFs into structured candidate profiles. Recruiters shouldn't be data-entry clerks.",
        metrics: { likes: 456 },
      },
    ],
    postingRecommendation: "repost",
    postingRationale:
      "Related parsing content went out recently. Post now because the ATS keyword angle is different from your PDF post — lead with buzzword gaming, not copy-paste, and use the educational carousel format.",
  },
  "match-never-saw-post": {
    pastPosts: [
      {
        platform: "LinkedIn",
        postedAt: "Dec 12, 2025",
        topicSummary: "Matching beats job boards",
        excerpt:
          "Job boards give you volume. Matching gives you fit. The best candidate often never saw your job post.",
        metrics: { likes: 691 },
      },
    ],
    postingRecommendation: "repost",
    postingRationale:
      "You covered matching vs job boards on LinkedIn in December. Post now with a founder-style story and a concrete example (one role, twelve fits) — the angle is the same theme but fresh narrative beats repeating the December hook verbatim.",
  },
  "match-apply-100": {
    pastPosts: [
      {
        platform: "TikTok",
        postedAt: "Jan 22, 2026",
        topicSummary: "Job search frustration",
        excerpt:
          "Why you apply to 100 jobs and hear back from 2 — matching > mass applying.",
        metrics: { views: 48200, likes: 3100 },
      },
    ],
    postingRecommendation: "new_platform",
    postingRationale:
      "This emotional job-search theme performed well on TikTok in January. Post now on TikTok again with a new hook (relevance over spray-and-pray) — short-form trends refresh every 6–8 weeks, and most views came from non-followers who will not see a repeat.",
  },
  "default-resume-screening": {
    pastPosts: [
      {
        platform: "LinkedIn",
        postedAt: "Feb 18, 2026",
        topicSummary: "Resume screening is outdated",
        excerpt:
          "Resumes tell you what candidates claim. Interviews show what they can do.",
        metrics: { likes: 842 },
      },
    ],
    postingRecommendation: "repost",
    postingRationale:
      "Similar content ran on LinkedIn in February. Post now with the founder-style format and tie explicitly to Talr AI Interview — adds product context your earlier post only hinted at.",
  },
  "default-candidates-hearing-back": {
    pastPosts: [
      {
        platform: "TikTok",
        postedAt: "Jan 22, 2026",
        topicSummary: "Application black hole",
        excerpt:
          "If you're applying everywhere and hearing nothing back, the process is broken — not you.",
        metrics: { views: 48200, likes: 3100 },
      },
    ],
    postingRecommendation: "new_platform",
    postingRationale:
      "You posted the application-frustration angle on TikTok. Post now focusing on hiring-process communication (this opportunity's angle) — same audience pain, new message for companies, works on TikTok as a follow-up not a duplicate.",
  },
  "default-job-volume": {
    pastPosts: [
      {
        platform: "LinkedIn",
        postedAt: "Dec 12, 2025",
        topicSummary: "Matching beats job boards",
        excerpt:
          "Job boards give you volume. Matching gives you fit.",
        metrics: { likes: 691 },
      },
      {
        platform: "TikTok",
        postedAt: "Jan 22, 2026",
        topicSummary: "Spray-and-pray applications",
        excerpt: "Why you apply to 100 jobs and hear back from 2.",
        metrics: { views: 48200, likes: 3100 },
      },
    ],
    postingRecommendation: "repost",
    postingRationale:
      "You have posted on volume-vs-fit on both channels. Post now with the carousel before/after funnel — visual format you have not used for this theme yet, so it feels new even though the idea is familiar.",
  },
  "default-agency-spreadsheets": {
    pastPosts: [
      {
        platform: "LinkedIn",
        postedAt: "Feb 4, 2026",
        topicSummary: "Agency workflow / spreadsheets",
        excerpt:
          "Agencies lose placements in email threads. One workflow beats ten disconnected tools.",
        metrics: { likes: 318 },
      },
    ],
    postingRecommendation: "skip",
    postingRationale:
      "Near-identical agency workflow thread went out 7 weeks ago with lower engagement. Skip unless you add a customer metric or agency testimonial — otherwise wait 10+ weeks before posting on spreadsheets again.",
  },
  "prof-hearing-back": {
    pastPosts: [
      {
        platform: "TikTok",
        postedAt: "Jan 22, 2026",
        topicSummary: "Candidates never hearing back",
        excerpt:
          "Candidates are tired of applying and never hearing back — here's what companies should do.",
        metrics: { views: 35000, likes: 2400 },
      },
    ],
    postingRecommendation: "repost",
    postingRationale:
      "You posted candidate-side frustration on TikTok in January. Post now with Talr professional profile as the solution — same topic, but shifts from venting to product-led accountability for companies.",
  },
  "agency-email-threads": {
    pastPosts: [
      {
        platform: "LinkedIn",
        postedAt: "Feb 4, 2026",
        topicSummary: "Agency workflow",
        excerpt:
          "Agencies lose placements in email threads. Centralize clients, reqs, and candidates in one workflow.",
        metrics: { likes: 318 },
      },
    ],
    postingRecommendation: "repost",
    postingRationale:
      "You posted agency email-thread pain in February. Post now with a problem-solution thread that opens with a specific placement lost — concrete story differentiates from the February general post.",
  },
  "dashboard-pipeline-blind": {
    pastPosts: [
      {
        platform: "LinkedIn",
        postedAt: "Mar 15, 2026",
        topicSummary: "Company dashboard walkthrough",
        excerpt:
          "Hiring managers shouldn't chase recruiters for pipeline updates. One dashboard for roles, candidates, and stage.",
        metrics: { likes: 224 },
      },
    ],
    postingRecommendation: "skip",
    postingRationale:
      "Dashboard walkthrough went out 2 weeks ago. Skip for now — post again when you have a customer quote, new feature, or hiring-manager testimonial to add.",
  },
};

function applyPostingInsight(opp: ContentOpportunity): ContentOpportunity {
  if (opp.topicId && POSTING_HISTORY_BY_TOPIC_ID[opp.topicId]) {
    return { ...opp, ...POSTING_HISTORY_BY_TOPIC_ID[opp.topicId] };
  }
  return enrichWithPostingHistory(opp);
}

export type HookSet = {
  contrarian: string[];
  story: string[];
  data: string[];
  tiktok: string[];
};

export type CarouselSlide = {
  number: number;
  title: string;
  subtitle?: string;
  content?: string;
};

export type RemixSet = {
  linkedinPost: string;
  carousel: CarouselSlide[];
  tiktokScript: string;
  comments: string[];
  hashtags: { linkedin: string; tiktok: string };
};

export type ContentBundle = {
  hooks: HookSet;
  remix: RemixSet;
};

export const DEFAULT_OPPORTUNITIES: ContentOpportunity[] = [
  {
    topicId: "default-resume-screening",
    topic: "Resume screening is becoming outdated",
    angle: "Companies should not depend only on resumes",
    whyUseful:
      "Talr has AI Interview and candidate evaluation — show what candidates can do, not just what they claim",
    bestPlatform: "LinkedIn",
    suggestedFormat: "Founder-style post",
    priority: "High",
  },
  {
    topicId: "default-candidates-hearing-back",
    topic: "Candidates are tired of applying and never hearing back",
    angle: "Hiring process needs better communication",
    whyUseful:
      "Talr supports better professional–company interaction across the hiring journey",
    bestPlatform: "TikTok",
    suggestedFormat: "Short emotional video",
    priority: "Medium",
  },
  {
    topicId: "default-job-volume",
    topic: "Job posts attract volume, not fit",
    angle: "Matching beats blasting listings to every job board",
    whyUseful:
      "Talr candidate matching helps companies reach relevant talent instead of more noise",
    bestPlatform: "LinkedIn",
    suggestedFormat: "Carousel post with before/after hiring funnel",
    priority: "High",
  },
  {
    topicId: "default-agency-spreadsheets",
    topic: "Agencies juggle too many clients with spreadsheets",
    angle: "One workflow for placements, not ten disconnected tools",
    whyUseful:
      "Talr agency workflow keeps recruiters, clients, and candidates in one place",
    bestPlatform: "LinkedIn",
    suggestedFormat: "Problem-solution thread",
    priority: "Medium",
  },
];

export const OPPORTUNITIES_BY_FEATURE: Record<string, ContentOpportunity[]> = {
  "ai-interview": [
    {
      topicId: "ai-resumes-vs-interviews",
      topic: "Resumes tell you what candidates claim. Interviews show what they can do",
      angle: "Stop hiring on paper credentials alone",
      whyUseful:
        "Talr AI Interview evaluates real skills before the first human conversation",
      bestPlatform: "LinkedIn",
      suggestedFormat: "Founder-style post",
      priority: "High",
    },
    {
      topicId: "ai-resume-screening-outdated",
      topic: "Resume screening is becoming outdated",
      angle: "Companies should not depend only on resumes",
      whyUseful:
        "Talr has AI Interview and candidate evaluation for fairer, faster screening",
      bestPlatform: "LinkedIn",
      suggestedFormat: "Contrarian hot take post",
      priority: "High",
    },
    {
      topicId: "ai-phone-screens",
      topic: "Phone screens waste everyone's time",
      angle: "Async AI interviews scale without burning recruiter hours",
      whyUseful:
        "Talr AI Interview filters qualified candidates before live calls",
      bestPlatform: "TikTok",
      suggestedFormat: "Day-in-the-life recruiter skit",
      priority: "Medium",
    },
  ],
  "resume-parsing": [
    {
      topicId: "parse-copy-paste",
      topic: "Recruiters still copy-paste from PDFs",
      angle: "Structured profiles beat messy resume files",
      whyUseful:
        "Talr resume parsing turns documents into searchable, comparable candidate data",
      bestPlatform: "LinkedIn",
      suggestedFormat: "Before/after screenshot post",
      priority: "High",
    },
    {
      topicId: "parse-ats-keywords",
      topic: "Keyword-stuffed resumes game the ATS",
      angle: "Parse for skills and experience, not buzzword bingo",
      whyUseful:
        "Talr resume parsing surfaces real qualifications recruiters care about",
      bestPlatform: "LinkedIn",
      suggestedFormat: "Educational carousel",
      priority: "Medium",
    },
  ],
  "candidate-matching": [
    {
      topicId: "match-never-saw-post",
      topic: "The best candidate never saw your job post",
      angle: "Matching finds fit; job boards find volume",
      whyUseful:
        "Talr candidate matching connects roles to professionals already in the network",
      bestPlatform: "LinkedIn",
      suggestedFormat: "Founder-style post",
      priority: "High",
    },
    {
      topicId: "match-apply-100",
      topic: "Job seekers apply to 100 roles and hear back from 2",
      angle: "Relevance over spray-and-pray applications",
      whyUseful:
        "Talr matching surfaces opportunities that actually fit skills and goals",
      bestPlatform: "TikTok",
      suggestedFormat: "Short emotional video",
      priority: "Medium",
    },
  ],
  "job-posting": [
    {
      topic: "Generic job descriptions repel great talent",
      angle: "Clear roles and realistic requirements win better applicants",
      whyUseful:
        "Talr job posting helps companies publish roles that attract the right audience",
      bestPlatform: "LinkedIn",
      suggestedFormat: "Do / Don't comparison post",
      priority: "High",
    },
  ],
  "professional-profile": [
    {
      topicId: "prof-hearing-back",
      topic: "Candidates are tired of applying and never hearing back",
      angle: "Hiring process needs better communication",
      whyUseful:
        "Talr professional profiles keep candidates visible and companies accountable",
      bestPlatform: "TikTok",
      suggestedFormat: "Short emotional video",
      priority: "High",
    },
    {
      topic: "LinkedIn profiles are not built for hiring teams",
      angle: "Professionals need a profile made for getting hired",
      whyUseful:
        "Talr professional profile highlights skills, interviews, and fit — not just headlines",
      bestPlatform: "LinkedIn",
      suggestedFormat: "Story-style post",
      priority: "Medium",
    },
  ],
  "company-dashboard": [
    {
      topicId: "dashboard-pipeline-blind",
      topic: "Hiring managers fly blind on pipeline health",
      angle: "One dashboard for roles, candidates, and stage — not five tabs",
      whyUseful:
        "Talr company dashboard gives leaders visibility without chasing recruiters for updates",
      bestPlatform: "LinkedIn",
      suggestedFormat: "Product walkthrough clip",
      priority: "High",
    },
  ],
  "agency-workflow": [
    {
      topicId: "agency-email-threads",
      topic: "Agencies lose placements in email threads",
      angle: "Centralize clients, reqs, and candidates in one workflow",
      whyUseful:
        "Talr agency workflow reduces handoffs and missed follow-ups",
      bestPlatform: "LinkedIn",
      suggestedFormat: "Problem-solution thread",
      priority: "High",
    },
  ],
};

const AI_INTERVIEW_BUNDLE: ContentBundle = {
  hooks: {
    contrarian: [
      "Stop shortlisting candidates only by resume.",
      "Your best candidate may not have the best resume.",
      "Resumes tell you what candidates claim. Interviews show what they can do.",
    ],
    data: [
      "We found one major gap in traditional hiring.",
      "Most hiring teams waste time before the first real interview.",
      "6 hours of resume screening. Minutes with AI Interview.",
    ],
    story: [
      "A recruiter spent 6 hours screening resumes. AI reduced it to minutes.",
      "One candidate looked average on paper but performed strongly in interview.",
      "We almost passed on our best hire because the resume was boring.",
    ],
    tiktok: [
      "This is why companies miss good candidates.",
      "Hiring is broken, and resumes are part of the problem.",
      "If you are applying for jobs, watch this.",
      "POV: Your resume gets 6 seconds. Your interview gets 20 minutes.",
    ],
  },
  remix: {
    linkedinPost: `Talr has launched AI Interview for companies.

Hiring teams don't need more applicants.
They need better signal before the first live call.

Here's what changes with AI Interview:

→ Candidates are evaluated on skills, not just resume keywords
→ Recruiters spend less time on repetitive phone screens
→ Strong performers who look "average on paper" still get seen
→ Companies move faster without lowering the bar

Resumes tell you what someone claims.
Interviews show what they can actually do.

If you're still hiring resume-first in 2026, you're optimizing for the wrong filter.

Talr.ai helps companies make hiring faster and smarter.

What's the biggest bottleneck on your team right now — volume or quality of signal?`,
    carousel: [
      { number: 1, title: "Hiring is changing", subtitle: "The old playbook is breaking" },
      { number: 2, title: "Resume screening is not enough", content: "Keywords ≠ capability\nPaper ≠ performance" },
      { number: 3, title: "AI Interview helps evaluate better", content: "Skills before live calls\nFairer, faster signal" },
      { number: 4, title: "Companies save time", content: "Less manual screening\nMore conversations that matter" },
      { number: 5, title: "Talr.ai helps make hiring faster", subtitle: "Smarter hiring starts here" },
    ],
    tiktokScript: `I used to spend six hours a night sorting resumes — and I still missed great candidates.

Resumes tell you what people claim. They don't show what they can actually do.

That's why we use Talr AI Interview. Candidates prove their skills before the first live call, so my team only talks to people who are worth the time.

Stop hiring on paper. Start hiring on proof. Check out Talr.ai.`,
    comments: [
      "This is exactly why hiring teams need better screening.",
      "Resume-first hiring often misses hidden talent.",
      "AI will not replace recruiters, but it can remove repetitive work.",
      "We passed on someone great last year because their resume was weak. Never again.",
      "How long does setup take for mid-size teams?",
    ],
    hashtags: {
      linkedin: "#Hiring #Recruitment #AIInterview #HRTech #TalentAcquisition",
      tiktok: "#Hiring #Recruitment #AIInterview #JobSearch #CareerTips #HRTech",
    },
  },
};

const DEFAULT_BUNDLE: ContentBundle = {
  hooks: AI_INTERVIEW_BUNDLE.hooks,
  remix: AI_INTERVIEW_BUNDLE.remix,
};

export const CONTENT_BY_TOPIC: Record<string, ContentBundle> = {
  "ai-interview": AI_INTERVIEW_BUNDLE,
  "resume-parsing": {
    hooks: {
      contrarian: [
        "Stop copy-pasting candidate data from PDFs.",
        "Your ATS is only as good as the data you feed it.",
      ],
      data: [
        "Recruiters lose hours every week fixing resume formatting.",
        "Parsed profiles surface skills PDFs hide.",
      ],
      story: [
        "One resume looked messy. Parsed data revealed a perfect skills match.",
        "We replaced manual data entry with Talr resume parsing.",
      ],
      tiktok: [
        "Why recruiters still fight PDFs in 2026",
        "Your resume parser might be the real bottleneck",
      ],
    },
    remix: {
      linkedinPost: `Talr resume parsing turns messy PDFs into structured candidate profiles.

Recruiters shouldn't be data-entry clerks.

When profiles are structured, teams compare candidates fairly and search faster.

Talr.ai — hire smarter, not harder.`,
      carousel: [
        { number: 1, title: "PDFs are a trap", subtitle: "Messy inputs, slow teams" },
        { number: 2, title: "Structure beats chaos", content: "Searchable skills\nComparable profiles" },
        { number: 3, title: "Talr resume parsing", content: "Automated extraction\nCleaner pipelines" },
        { number: 4, title: "Recruiters win time back", content: "Less admin\nMore conversations" },
        { number: 5, title: "Talr.ai", subtitle: "Smarter hiring data" },
      ],
      tiktokScript: `I'm tired of copy-pasting candidate info out of broken PDFs.

Talr resume parsing turns those files into clean profiles I can actually search and compare.

Less admin, more real conversations. That's the win. Talr.ai.`,
      comments: [
        "Parsing quality makes or breaks our workflow.",
        "Structured profiles should be the default.",
      ],
      hashtags: {
        linkedin: "#Recruitment #HRTech #ResumeParsing #Hiring",
        tiktok: "#Recruitment #JobSearch #HRTech",
      },
    },
  },
  "candidate-matching": {
    hooks: {
      contrarian: [
        "Job boards give you volume. Matching gives you fit.",
        "More applicants won't fix a broken funnel.",
      ],
      data: [
        "The best match often never saw your job post.",
        "Relevance beats application count.",
      ],
      story: [
        "We stopped blasting listings and started matching — time-to-hire dropped.",
        "One role, twelve strong fits, zero spam.",
      ],
      tiktok: [
        "Why you apply to 100 jobs and hear back from 2",
        "Matching > mass applying",
      ],
    },
    remix: {
      linkedinPost: `Talr candidate matching connects the right people to the right roles — without the noise of spray-and-pray hiring.`,
      carousel: [
        { number: 1, title: "Volume ≠ fit" },
        { number: 2, title: "Matching finds relevance" },
        { number: 3, title: "Talr connects talent to roles" },
        { number: 4, title: "Faster hires" },
        { number: 5, title: "Talr.ai" },
      ],
      tiktokScript: `I applied to a hundred roles and heard back from two. Sound familiar?

Job boards give you volume. Matching gives you fit — and that's what Talr is built for.

Stop spraying applications. Start finding roles that actually match your skills. Talr.ai.`,
      comments: [
        "Matching is the future of hiring marketplaces.",
        "We need less noise, more signal.",
      ],
      hashtags: {
        linkedin: "#Hiring #TalentAcquisition #Recruitment",
        tiktok: "#JobSearch #Hiring",
      },
    },
  },
};

type TopicHistoryRule = {
  keywords: string[];
  pastPosts: PastPostedContent[];
  postingRecommendation: PostingRecommendation;
  postingRationale: string;
};

const TOPIC_HISTORY_RULES: TopicHistoryRule[] = [
  {
    keywords: [
      "resume screening",
      "resumes tell",
      "resume-first",
      "depend only on resumes",
      "paper credentials",
    ],
    pastPosts: [
      {
        platform: "LinkedIn",
        postedAt: "Feb 18, 2026",
        topicSummary: "Resume screening is outdated",
        excerpt:
          "Resumes tell you what candidates claim. Interviews show what they can do. Stop hiring resume-first in 2026.",
        metrics: { likes: 842 },
      },
    ],
    postingRecommendation: "skip",
    postingRationale:
      "You posted the same contrarian angle on LinkedIn 5 weeks ago and it performed well. Reposting now may feel repetitive to followers who already engaged — wait 8–12 weeks or use a clearly different hook.",
  },
  {
    keywords: ["phone screen", "async ai interview", "waste everyone's time"],
    pastPosts: [
      {
        platform: "LinkedIn",
        postedAt: "Jan 8, 2026",
        topicSummary: "AI Interview launch",
        excerpt:
          "Talr has launched AI Interview for companies. Hiring teams need better signal before the first live call.",
        metrics: { likes: 1203 },
      },
    ],
    postingRecommendation: "repost",
    postingRationale:
      "You covered AI Interview on LinkedIn, but this opportunity focuses on async phone-screen replacement — a distinct angle. Repost with the skit format on TikTok or a recruiter POV story rather than repeating the launch post.",
  },
  {
    keywords: ["copy-paste", "pdf", "keyword-stuffed", "ats"],
    pastPosts: [
      {
        platform: "LinkedIn",
        postedAt: "Mar 2, 2026",
        topicSummary: "Resume parsing / PDF pain",
        excerpt:
          "Talr resume parsing turns messy PDFs into structured candidate profiles. Recruiters shouldn't be data-entry clerks.",
        metrics: { likes: 456 },
      },
    ],
    postingRecommendation: "repost",
    postingRationale:
      "Similar theme went out recently on LinkedIn with moderate engagement. The educational carousel format here is different enough to test — lead with ATS keyword gaming, not PDF copy-paste.",
  },
  {
    keywords: ["job post", "never saw your job", "apply to 100", "spray-and-pray", "volume, not fit"],
    pastPosts: [
      {
        platform: "LinkedIn",
        postedAt: "Dec 12, 2025",
        topicSummary: "Matching beats job boards",
        excerpt:
          "Job boards give you volume. Matching gives you fit. The best candidate often never saw your job post.",
        metrics: { likes: 691 },
      },
      {
        platform: "TikTok",
        postedAt: "Jan 22, 2026",
        topicSummary: "Job search frustration",
        excerpt:
          "Why you apply to 100 jobs and hear back from 2 — matching > mass applying.",
        metrics: { views: 48200, likes: 3100 },
      },
    ],
    postingRecommendation: "new_platform",
    postingRationale:
      "You've covered matching vs volume on both LinkedIn and TikTok. If the suggested platform matches where you already posted, skip or wait; otherwise adapt for the platform you have not used yet for this angle.",
  },
  {
    keywords: ["never hearing back", "black hole", "tired of applying"],
    pastPosts: [
      {
        platform: "TikTok",
        postedAt: "Jan 22, 2026",
        topicSummary: "Job search frustration",
        excerpt:
          "If you're applying everywhere and hearing nothing back, the resume-first process is the problem.",
        metrics: { views: 48200, likes: 3100 },
      },
    ],
    postingRecommendation: "new_platform",
    postingRationale:
      "Strong TikTok performance on this emotional theme 3 months ago. You have not posted it on LinkedIn — worth a story-style post for hiring managers and job seekers there.",
  },
  {
    keywords: ["agency", "spreadsheet", "email thread", "placements"],
    pastPosts: [
      {
        platform: "LinkedIn",
        postedAt: "Feb 4, 2026",
        topicSummary: "Agency workflow",
        excerpt:
          "Agencies lose placements in email threads. One workflow for clients, reqs, and candidates beats ten disconnected tools.",
        metrics: { likes: 318 },
      },
    ],
    postingRecommendation: "skip",
    postingRationale:
      "You posted a near-identical problem-solution thread on LinkedIn 7 weeks ago with lower engagement. Pause on this angle unless you have a customer story or metric to add.",
  },
  {
    keywords: ["generic job description", "job descriptions repel"],
    pastPosts: [],
    postingRecommendation: "ok",
    postingRationale:
      "No prior posts on job-description quality. This is a fresh topic — safe to publish on LinkedIn with the do/don't format.",
  },
  {
    keywords: ["linkedin profiles", "profile made for getting hired"],
    pastPosts: [],
    postingRecommendation: "ok",
    postingRationale:
      "Professional profile positioning is new for your channels. Good opportunity to establish Talr's candidate-side story.",
  },
  {
    keywords: ["pipeline health", "fly blind", "company dashboard"],
    pastPosts: [
      {
        platform: "LinkedIn",
        postedAt: "Mar 15, 2026",
        topicSummary: "Company dashboard walkthrough",
        excerpt:
          "Hiring managers shouldn't chase recruiters for pipeline updates. One dashboard for roles, candidates, and stage.",
        metrics: { likes: 224 },
      },
    ],
    postingRecommendation: "skip",
    postingRationale:
      "Product walkthrough for the dashboard went out 2 weeks ago. Wait for a customer quote or new feature before posting again on the same theme.",
  },
];

function matchesTopicHistory(text: string, keywords: string[]): boolean {
  const normalized = text.toLowerCase();
  return keywords.some((k) => normalized.includes(k));
}

function enrichWithPostingHistory(opp: ContentOpportunity): ContentOpportunity {
  const haystack = `${opp.topic} ${opp.angle}`;
  const rule = TOPIC_HISTORY_RULES.find((r) =>
    matchesTopicHistory(haystack, r.keywords)
  );

  if (!rule) {
    return {
      ...opp,
      pastPosts: [],
      postingRecommendation: "ok",
      postingRationale:
        "We have not published on this exact theme in the last 90 days. This is a fresh angle for your audience.",
    };
  }

  return {
    ...opp,
    pastPosts: rule.pastPosts,
    postingRecommendation: rule.postingRecommendation,
    postingRationale: rule.postingRationale,
  };
}

export function getMockOpportunities(feature: string): ContentOpportunity[] {
  const base = OPPORTUNITIES_BY_FEATURE[feature] ?? DEFAULT_OPPORTUNITIES;
  return base.map(applyPostingInsight);
}

export const POSTING_RECOMMENDATION_LABELS: Record<PostingRecommendation, string> = {
  ok: "Good to post",
  repost: "Repost with new angle",
  new_platform: "Try a new platform",
  skip: "Consider skipping",
};

function mergeHooks(base: HookSet, extra?: Partial<HookSet>): HookSet {
  if (!extra) return base;
  return {
    contrarian: [...(extra.contrarian ?? []), ...base.contrarian].slice(0, 4),
    data: [...(extra.data ?? []), ...base.data].slice(0, 4),
    story: [...(extra.story ?? []), ...base.story].slice(0, 4),
    tiktok: [...(extra.tiktok ?? []), ...base.tiktok].slice(0, 4),
  };
}

const AUDIENCE_HOOK_ADDITIONS: Record<string, Partial<HookSet>> = {
  recruiters: {
    contrarian: ["Your pipeline is full of resumes — not proof of skill."],
    story: ["Recruiters: stop screening paper. Start screening performance."],
  },
  companies: {
    data: ["Hiring managers lose weeks before the first meaningful interview."],
    contrarian: ["More applicants won't fix a broken hiring funnel."],
  },
  "job-seekers": {
    tiktok: ["If you're applying everywhere and hearing nothing back, watch this."],
    contrarian: ["The job search isn't broken — the resume-first process is."],
  },
  agencies: {
    story: ["Agencies: one lost email thread = one lost placement."],
    contrarian: ["Spreadsheets are not a recruiting workflow."],
  },
  "hiring-managers": {
    data: ["Most interviews happen before candidates are actually ready."],
    contrarian: ["You don't need more CVs. You need better signal."],
  },
};

const AUDIENCE_POST_INTRO: Record<string, string> = {
  recruiters: "For hiring teams and recruiters:\n\n",
  companies: "For companies scaling hiring without more chaos:\n\n",
  "job-seekers": "For job seekers who are done with the black hole:\n\n",
  agencies: "For agencies juggling clients and candidates:\n\n",
  "hiring-managers": "For hiring managers who need clarity, not more noise:\n\n",
};

export function getContentBundle(feature: string, audience?: string): ContentBundle {
  const base = CONTENT_BY_TOPIC[feature] ?? DEFAULT_BUNDLE;
  if (!audience || !AUDIENCE_HOOK_ADDITIONS[audience]) {
    return base;
  }
  const hooks = mergeHooks(base.hooks, AUDIENCE_HOOK_ADDITIONS[audience]);
  const intro = AUDIENCE_POST_INTRO[audience] ?? "";
  return {
    hooks,
    remix: {
      ...base.remix,
      linkedinPost: intro ? `${intro}${base.remix.linkedinPost}` : base.remix.linkedinPost,
    },
  };
}

export const AUDIENCE_LABELS: Record<string, string> = {
  recruiters: "Recruiters",
  companies: "Companies",
  "job-seekers": "Job seekers",
  agencies: "Agencies",
  "hiring-managers": "Hiring managers",
};

export function suggestToneFromFormat(suggestedFormat: string, bestPlatform: string): string {
  const f = suggestedFormat.toLowerCase();
  if (f.includes("emotional") || f.includes("skit") || f.includes("video")) return "bold";
  if (f.includes("founder") || f.includes("contrarian") || f.includes("hot take")) return "bold";
  if (f.includes("educational") || f.includes("carousel") || f.includes("comparison")) return "educational";
  if (f.includes("walkthrough") || f.includes("thread")) return "professional";
  return bestPlatform.toLowerCase() === "tiktok" ? "bold" : "professional";
}

export const FEATURE_LABELS: Record<string, string> = {
  "ai-interview": "AI Interview",
  "resume-parsing": "Resume parsing",
  "candidate-matching": "Candidate matching",
  "job-posting": "Job posting",
  "professional-profile": "Professional profile",
  "company-dashboard": "Company dashboard",
  "agency-workflow": "Agency workflow",
};

/** Product context for LLM prompts — what Talr does for each feature */
export const FEATURE_VALUE_PROPS: Record<string, string> = {
  "ai-interview":
    "Talr AI Interview lets companies evaluate real skills asynchronously before live recruiter calls — less resume bias, faster shortlists, fairer screening.",
  "resume-parsing":
    "Talr resume parsing turns PDFs into structured, searchable candidate profiles so recruiters compare skills instead of fighting formatting.",
  "candidate-matching":
    "Talr candidate matching connects roles to relevant professionals in the network — fit over job-board volume and spray-and-pray applications.",
  "job-posting":
    "Talr job posting helps companies publish clearer roles that attract the right applicants instead of generic listings that pull noise.",
  "professional-profile":
    "Talr professional profiles showcase skills, interviews, and fit for hiring teams — not just LinkedIn headlines — and improve candidate–company communication.",
  "company-dashboard":
    "Talr company dashboard gives hiring leaders one view of roles, candidates, and pipeline stage without chasing recruiters across tools.",
  "agency-workflow":
    "Talr agency workflow centralizes clients, reqs, and candidates so agencies stop losing placements in email threads and spreadsheets.",
};

export function platformToValue(platform: string): string {
  return platform.toLowerCase() === "tiktok" ? "tiktok" : "linkedin";
}
