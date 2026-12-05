import {
  CriterionDetail,
  FlashcardItem,
  LearnerProfile,
  LessonItem,
  MistakeItem,
  PrioritySkill,
  SessionPreset,
  StudyDuration,
  WritingIssue,
} from "../types/bandup";

export const ASSETS = {
  learnerAvatar: "/src/assets/images/avatar_learner_1795802346419.jpg",
  todayIllustration: "/src/assets/images/today_session_illustration_1795802347393.jpg",
  examinerAvatar: "/src/assets/images/examiner_avatar_1795802347393.jpg",
} as const;

export const DEFAULT_PROFILE: LearnerProfile = {
  name: "Maya Lin",
  currentLevel: "Upper-Intermediate (B2)",
  examTrack: "Academic",
  targetBand: "Band 7.5",
  estimatedBand: "6.5",
  officialScore: "None recorded",
  dailyCommitment: "15 min / day",
  examDate: "2026-12-21",
  daysUntilExam: 24,
  interests: ["Technology & AI", "Urban Design"],
};

export const SESSION_PRESETS: Record<StudyDuration, SessionPreset> = {
  "5": {
    duration: "5",
    meta: "Knowledge Hub · 5 min · Quick micro-drill",
    title: "Fix 4 Subject-Verb Agreement Patterns",
    desc: "Rapidly self-correct 4 sentences pulled from your recent Task 2 essay before your commute.",
    steps: ["Spot collective noun traps", "Lock in 4 quick rewrites"],
    cta: "Start 5-min Learning",
    targetRoute: "learning-session",
  },
  "15": {
    duration: "15",
    meta: "Writing Studio · 15 min · +0.5 Est. Band impact",
    title: "Task 2: Natural Concession & Paragraph Transitions",
    desc: 'Replace repetitive mechanical linkers ("On the other hand") with concise concession clauses based on your recent urban transport essay.',
    steps: ["Spot 3 mechanical linkers", "Self-edit 2 topic sentences"],
    cta: "Start 15-min Learning",
    targetRoute: "learning-session",
  },
  "30": {
    duration: "30",
    meta: "Writing + Speaking · 30 min · +0.5 Est. Band impact",
    title: "Task 2 Paragraph Rewrite & Part 3 Follow-Up",
    desc: "Refine your body paragraph cohesion, then defend your argument aloud with the AI Speaking Examiner.",
    steps: ["Revise 2 body paragraphs", "Answer 3 Part 3 follow-ups"],
    cta: "Start 30-min Learning",
    targetRoute: "writing-studio",
  },
  "60": {
    duration: "60",
    meta: "Exam Center · 60 min · Full diagnostic block",
    title: "Timed Writing Task 1 + Task 2 Simulation",
    desc: "Complete a full 60-minute Academic Writing block with progressive AI feedback and Mistake DNA tagging.",
    steps: ["Task 1 chart (20 min)", "Task 2 essay + review (40 min)"],
    cta: "Start 60-min Learning",
    targetRoute: "exam-center",
  },
};

export const PRIORITY_SKILLS: PrioritySkill[] = [
  {
    id: "writing-coherence",
    name: "Writing · Coherence",
    icon: "edit_note",
    estBand: "Est. 6.0",
    badgeTone: "warning",
    progressPct: 72,
    barColor: "primary",
    subtitle: "Goal 7.5 · Highest band lever",
    ctaLabel: "Drill now",
    route: "writing-studio",
  },
  {
    id: "speaking-lexical",
    name: "Speaking · Lexical Range",
    icon: "mic",
    estBand: "Est. 6.5",
    badgeTone: "primary",
    progressPct: 82,
    barColor: "ai-accent",
    subtitle: "Goal 7.5 · Part 3 collocations",
    ctaLabel: "Practice",
    route: "speaking-studio",
  },
  {
    id: "reading-inference",
    name: "Reading · Inference",
    icon: "article",
    estBand: "Est. 7.0",
    badgeTone: "success",
    progressPct: 90,
    barColor: "success",
    subtitle: "Goal 7.5 · True / False / Not Given",
    ctaLabel: "Quick set",
    route: "reading-studio",
  },
];

export const MISTAKE_DNA_ITEMS: MistakeItem[] = [
  {
    id: "sv-agreement",
    count: "4x",
    badgeTone: "warning",
    title: "Subject-Verb Agreement with Plural & Collective Nouns",
    category: "Grammar",
    subtitle: "Grammar · Collective & uncountable nouns",
    source: "From Writing Task 2 (Yesterday)",
    wrongExample: '"Public transport systems requires substantial investment"',
    rightExample: '"systems require"',
    lastSeen: "Yesterday",
    actionLabel: "Practice 5-min Drill",
    targetRoute: "learning-session",
  },
  {
    id: "mechanical-linkers",
    count: "3x",
    badgeTone: "warning",
    title: "Overuse of Mechanical Sentence-Initial Linkers",
    category: "Coherence",
    subtitle: 'Coherence · "On the other hand" in Task 2',
    source: "From Writing Task 2 (2 days ago)",
    wrongExample: '"On the other hand, rural communities..."',
    rightExample: '"While cities benefit from rail, rural communities..."',
    lastSeen: "Included in today's 15-min session",
    actionLabel: "Open Cohesion Lab",
    targetRoute: "writing-studio",
  },
  {
    id: "vowel-contrast",
    count: "3x",
    badgeTone: "primary",
    title: "Short vs. Long Vowel Contrast (/ɪ/ vs /iː/)",
    category: "Pronunciation",
    subtitle: "Pronunciation · /ɪ/ vs /iː/ in Speaking Part 2",
    source: "From Speaking Part 2 (Riverside Park)",
    note: 'Detected in "...ten minutes from where I live" (pronounced close to "leave").',
    lastSeen: "2-min shadowing exercise",
    actionLabel: "Shadow Audio",
    targetRoute: "listening-studio",
  },
  {
    id: "verb-collocations",
    count: "2x",
    badgeTone: "primary",
    title: "Informal Verb Collocations in Academic Essays",
    category: "Vocabulary",
    subtitle: "Vocabulary · Informal verb replacements",
    source: "From Diagnostic Writing",
    wrongExample: '"make traffic smaller"',
    rightExample: '"alleviate traffic congestion"',
    lastSeen: "3 days ago",
    actionLabel: "Review Flashcards",
    targetRoute: "knowledge-hub",
  },
  {
    id: "qualifier-traps",
    count: "1x",
    badgeTone: "success",
    title: "False vs. Not Given Qualifier Traps",
    category: "Comprehension",
    subtitle: "Comprehension · Absolute qualifiers",
    source: "From Reading Passage 2",
    note: 'Watch for absolute qualifiers ("all", "eliminated") when the passage only states partial reductions ("reduced payback periods").',
    lastSeen: "4 days ago",
    actionLabel: "Practice 3 Items",
    targetRoute: "reading-studio",
  },
];

export const LIBRARY_LESSONS: LessonItem[] = [
  {
    id: "listening-part3",
    category: "Listening",
    meta: "20 min · B2",
    title: "Part 3 Academic Discussion Traps",
    description: "Track speaker agreement and self-corrections in university tutorial dialogues.",
    progress: 100,
    route: "listening-studio",
  },
  {
    id: "reading-tfng",
    category: "Reading",
    meta: "15 min · B2+",
    title: "True / False / Not Given Speed Scan",
    description: "Distinguish unsupported claims from direct contradictions under time pressure.",
    progress: 65,
    route: "reading-studio",
  },
  {
    id: "writing-task1",
    category: "Writing",
    meta: "20 min · C1",
    title: "Task 1 Data Trends & Comparisons",
    description:
      "Group key chart features and write crisp overview paragraphs without listing numbers.",
    progress: 30,
    route: "writing-task1",
  },
  {
    id: "speaking-part2",
    category: "Speaking",
    meta: "12 min · B2+",
    title: "Part 2 Two-Minute Story Structure",
    description:
      "Pace your cue card response naturally without running out of ideas at 60 seconds.",
    progress: 50,
    route: "speaking-studio",
  },
  {
    id: "vocab-urban",
    category: "Vocabulary",
    meta: "10 min · B2–C1",
    title: "Urbanization & Policy Collocations",
    description:
      'High-utility verb-noun pairs like "alleviate congestion" and "implement subsidies".',
    progress: 100,
    route: "knowledge-hub",
  },
  {
    id: "grammar-relative",
    category: "Grammar",
    meta: "15 min · B2",
    title: "Complex Relative Clauses in Context",
    description: "Combine short simple sentences cleanly using non-defining relative clauses.",
    progress: 0,
    route: "learning-session",
  },
];

export const INITIAL_FLASHCARDS: FlashcardItem[] = [
  {
    id: "fc-mitigate",
    word: "mitigate",
    phonetic: "/ˈmɪt.ɪ.ɡeɪt/",
    pos: "verb",
    source: "Reading Passage 2",
    interval: "4 days",
    sentenceBefore: '"Localized microgrids help cities ',
    sentenceHighlight: "mitigate",
    sentenceAfter: ' widespread blackouts."',
    definition: "To make something less severe, harmful, or painful.",
    collocations: "mitigate risks, mitigate congestion, mitigate impact",
  },
  {
    id: "fc-alleviate",
    word: "alleviate",
    phonetic: "/əˈliː.vi.eɪt/",
    pos: "verb",
    source: "Diagnostic Writing",
    interval: "2 days",
    sentenceBefore: '"Expanding affordable rail networks can ',
    sentenceHighlight: "alleviate",
    sentenceAfter: ' traffic congestion in growing suburbs."',
    definition: "To make suffering, deficiency, or a problem less severe.",
    collocations: "alleviate traffic congestion, alleviate poverty, alleviate pressure",
  },
  {
    id: "fc-intermittent",
    word: "intermittent",
    phonetic: "/ˌɪn.təˈmɪt.ənt/",
    pos: "adjective",
    source: "Reading Passage 2",
    interval: "1 day",
    sentenceBefore: '"Critics nevertheless note that ',
    sentenceHighlight: "intermittent",
    sentenceAfter: ' sunlight still requires battery reserves."',
    definition: "Occurring at irregular intervals; not continuous or steady.",
    collocations: "intermittent supply, intermittent renewable power, intermittent rainfall",
  },
  {
    id: "fc-induced-demand",
    word: "induced demand",
    phonetic: "/ɪnˈdjuːst dɪˈmɑːnd/",
    pos: "noun phrase",
    source: "Writing Studio · Task 2",
    interval: "6 days",
    sentenceBefore: '"Expanding multi-lane roads often triggers ',
    sentenceHighlight: "induced demand",
    sentenceAfter: ' within a few years."',
    definition: "Phenomenon where increasing supply of road capacity causes more people to drive.",
    collocations: "trigger induced demand, offset induced demand, urban sprawl",
  },
];

export const DEFAULT_ESSAY_V2 = `As urban populations continue to expand, city planners face growing pressure to ease traffic congestion. I strongly agree that public funding should prioritize rail and bus networks rather than widening existing highways.

Public transport systems requires substantial initial investment, yet they move far more commuters per square meter than private vehicles. Expanding multi-lane roads often triggers induced demand, meaning newly added lanes fill up again within a few years.

On the other hand, rural communities without dense transit corridors still rely on well-maintained roads for essential deliveries. Nevertheless, concentrating municipal budgets on reliable metro and electric bus lines offers the most sustainable long-term solution for crowded cities.`;

export const DEFAULT_ESSAY_V1 = `City planners are facing traffic problems as populations grow. I agree that governments should spend more money on public transport instead of building wider roads.

Public transport systems requires a lot of money at first, but buses and trains carry more people than cars. Building bigger roads only creates more traffic later.

On the other hand, people in rural areas still need good roads. In conclusion, investing in trains and buses is better for cities.`;

export const DEFAULT_WRITING_ISSUES: WritingIssue[] = [
  {
    id: "issue-sv",
    criterion: "Grammar",
    paragraph: "Para 2",
    excerpt: "Public transport systems requires",
    hint1: "Hint 1: Check subject-verb agreement before editing.",
    hint2: "Hint 2: 'systems' is plural, so the verb should drop the '-s'.",
    findText: "systems requires",
    replaceText: "systems require",
  },
  {
    id: "issue-cc",
    criterion: "Cohesion",
    paragraph: "Para 3",
    excerpt: "On the other hand, rural communities...",
    hint1: "Hint 1: You used this linker in your last 2 essays. Try a concession clause instead.",
    hint2:
      "Hint 2: Start with 'Admittedly, rural communities...' or 'While urban areas benefit from rail...'",
    findText: "On the other hand, rural communities",
    replaceText: "Admittedly, rural communities",
  },
];

export const DEFAULT_CRITERIA_DETAILS: Record<"tr" | "cc" | "lr" | "gra", CriterionDetail> = {
  tr: {
    key: "tr",
    label: "Task Response",
    score: "7.0",
    why: "You take a clear position in the introduction and support both arguments with relevant urban transport examples.",
    how: "Add one brief sentence in the conclusion summarizing why rural road maintenance remains secondary.",
  },
  cc: {
    key: "cc",
    label: "Coherence & Cohesion",
    score: "6.0",
    why: 'Your paragraphing is logical, but starting Paragraph 3 with "On the other hand" feels mechanical and mirrors patterns from your previous two essays.',
    how: 'Use a concession clause ("While urban areas benefit from rail...") or "Admittedly," to link your counterpoint smoothly to Paragraph 2.',
  },
  lr: {
    key: "lr",
    label: "Lexical Resource",
    score: "6.5",
    why: 'Strong domain terms like "induced demand" and "dense transit corridors" raise precision.',
    how: 'Swap "growing pressure" for a sharper collocation such as "mounting pressure" or "acute congestion".',
  },
  gra: {
    key: "gra",
    label: "Grammar & Accuracy",
    score: "6.5",
    why: 'Good mix of complex clauses, held back by a subject-verb agreement slip in "systems requires".',
    how: "Proofread plural noun phrases before submitting—run the 5-minute Agreement drill in Mistake DNA.",
  },
};
