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

export interface CoachEvidence {
  responseLanguage?: "en" | "vi";
  responseKind?: "ANSWER" | "INSUFFICIENT_EVIDENCE" | "PRIVACY" | "FABRICATION";
  groundingStatus?: "GROUNDED" | "UNAVAILABLE";
  providerMode?: "OPENAI" | "SIMULATED" | "POLICY";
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
