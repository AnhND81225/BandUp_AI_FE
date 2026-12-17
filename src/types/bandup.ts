export type AppRoute =
  | "today"
  | "onboarding"
  | "diagnostic"
  | "learning-hub"
  | "ai-studio"
  | "writing-studio"
  | "writing-task1"
  | "speaking-studio"
  | "reading-studio"
  | "listening-studio"
  | "mistake-dna"
  | "my-progress"
  | "knowledge-hub"
  | "exam-center"
  | "learning-session"
  | "assessment"
  | "settings"
  | "admin";

export type StudyDuration = "5" | "15" | "30" | "60";

export interface LearnerProfile {
  name: string;
  currentLevel: string;
  examTrack: "Academic" | "General Training";
  targetBand: string;
  estimatedBand: string;
  officialScore: string;
  dailyCommitment: string;
  examDate: string;
  daysUntilExam: number;
  interests: string[];
}

export interface SessionPreset {
  duration: StudyDuration;
  meta: string;
  title: string;
  desc: string;
  steps: string[];
  cta: string;
  targetRoute: AppRoute;
}

export interface PrioritySkill {
  id: string;
  name: string;
  icon: string;
  estBand: string;
  badgeTone: "warning" | "primary" | "success";
  progressPct: number;
  barColor: "primary" | "ai-accent" | "success";
  subtitle: string;
  ctaLabel: string;
  route: AppRoute;
}

export interface MistakeItem {
  id: string;
  count: string;
  badgeTone: "warning" | "primary" | "success";
  title: string;
  category: "Grammar" | "Vocabulary" | "Pronunciation" | "Coherence" | "Comprehension";
  subtitle: string;
  source: string;
  wrongExample?: string;
  rightExample?: string;
  note?: string;
  lastSeen: string;
  actionLabel: string;
  targetRoute: AppRoute;
}

export interface LessonItem {
  id: string;
  category: "Writing" | "Speaking" | "Reading" | "Listening" | "Vocabulary" | "Grammar";
  meta: string;
  title: string;
  description: string;
  progress: number;
  route: AppRoute;
}

export interface FlashcardItem {
  id: string;
  word: string;
  phonetic: string;
  pos: string;
  source: string;
  interval: string;
  sentenceBefore: string;
  sentenceHighlight: string;
  sentenceAfter: string;
  definition: string;
  collocations: string;
}

export interface CriterionDetail {
  key: "tr" | "cc" | "lr" | "gra";
  label: string;
  score: string;
  why: string;
  how: string;
}

export interface WritingIssue {
  id: string;
  criterion: string;
  paragraph: string;
  excerpt: string;
  hint1: string;
  hint2: string;
  findText?: string;
  replaceText?: string;
  resolved?: boolean;
}

export interface CoachEvidence {
  groundingStatus?: "GROUNDED" | "UNAVAILABLE";
  providerMode?: "OPENAI" | "SIMULATED";
  learnerContextNotice?: string;
  citations?: {
    chunkId: string;
    documentVersionId: string;
    quote: string;
    label?: string | null;
    attribution?: string | null;
    url?: string | null;
  }[];
}
export interface CoachMessage extends CoachEvidence {
  id: string;
  role: "user" | "assistant" | "error";
  text: string;
}
