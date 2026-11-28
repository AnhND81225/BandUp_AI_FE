import { useSavedDraft } from "../hooks/useSavedDraft";
import React, { createContext, useContext, useEffect, useState } from "react";
import {
  DEFAULT_CRITERIA_DETAILS,
  DEFAULT_ESSAY_V2,
  DEFAULT_PROFILE,
  DEFAULT_WRITING_ISSUES,
  INITIAL_FLASHCARDS,
} from "../data/mockCurriculum";
import {
  AppRoute,
  CoachMessage,
  CriterionDetail,
  FlashcardItem,
  LearnerProfile,
  StudyDuration,
  WritingIssue,
} from "../types/bandup";

interface AssessmentSnapshot {
  estimatedBand: string;
  summary: string;
  criteria: Record<"tr" | "cc" | "lr" | "gra", CriterionDetail>;
  essayText: string;
  title: string;
}

interface AppContextValue {
  route: AppRoute;
  navigate: (route: AppRoute) => void;
  profile: LearnerProfile;
  updateProfile: (patch: Partial<LearnerProfile>) => void;
  selectedDuration: StudyDuration;
  setSelectedDuration: (d: StudyDuration) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
  coachOpen: boolean;
  setCoachOpen: (v: boolean) => void;
  coachMessages: Record<string, CoachMessage[]>;
  sendCoachQuestion: (contextName: string, question: string) => Promise<void>;
  coachLoading: boolean;
  flashcards: FlashcardItem[];
  saveFlashcard: (card: Omit<FlashcardItem, "id" | "interval">) => boolean;
  essayDraft: string;
  draftSaveStatus: string;
  setEssayDraft: (val: string) => void;
  writingIssues: WritingIssue[];
  setWritingIssues: React.Dispatch<React.SetStateAction<WritingIssue[]>>;
  assessment: AssessmentSnapshot;
  setAssessment: React.Dispatch<React.SetStateAction<AssessmentSnapshot>>;
  selectedAIStudio: string;
  setSelectedAIStudio: (studio: string) => void;
  listeningStartMode: "quiz" | "dictation" | "shadowing";
  setListeningStartMode: (m: "quiz" | "dictation" | "shadowing") => void;
}

const VALID_ROUTES: AppRoute[] = [
  "today",
  "onboarding",
  "diagnostic",
  "learning-hub",
  "ai-studio",
  "writing-studio",
  "writing-task1",
  "speaking-studio",
  "reading-studio",
  "listening-studio",
  "mistake-dna",
  "my-progress",
  "knowledge-hub",
  "exam-center",
  "learning-session",
  "assessment",
  "settings",
  "admin",
];

function parseHashRoute(): AppRoute {
  const raw = window.location.hash.replace(/^#\/?/, "").trim();
  if (VALID_ROUTES.includes(raw as AppRoute)) {
    return raw as AppRoute;
  }
  return "today";
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute());
  const [profile, setProfile] = useState<LearnerProfile>(() => {
    try {
      const saved = localStorage.getItem("bandup_profile");
      return saved ? { ...DEFAULT_PROFILE, ...JSON.parse(saved) } : DEFAULT_PROFILE;
    } catch {
      return DEFAULT_PROFILE;
    }
  });

  const [selectedDuration, setSelectedDuration] = useState<StudyDuration>("15");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [coachOpen, setCoachOpen] = useState(true);
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachMessages, setCoachMessages] = useState<Record<string, CoachMessage[]>>({});
  const [flashcards, setFlashcards] = useState<FlashcardItem[]>(INITIAL_FLASHCARDS);
  const { text: essayDraft, setText: setEssayDraft, saveStatus: draftSaveStatus } = useSavedDraft("bandup_draft_task2_v1", DEFAULT_ESSAY_V2);
  const [writingIssues, setWritingIssues] = useState<WritingIssue[]>(DEFAULT_WRITING_ISSUES);
  const [selectedAIStudio, setSelectedAIStudio] = useState("Writing Coach");
  const [listeningStartMode, setListeningStartMode] = useState<"quiz" | "dictation" | "shadowing">("quiz");
  const [assessment, setAssessment] = useState<AssessmentSnapshot>({
    estimatedBand: "6.5",
    summary:
      "Your argument structure is clear and well-supported. Resolving two agreement slips and diversifying paragraph linkers will move this draft to Band 7.0+.",
    criteria: DEFAULT_CRITERIA_DETAILS,
    essayText: DEFAULT_ESSAY_V2,
    title: "Writing Task 2 · Urban Transport Essay",
  });

  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const navigate = (next: AppRoute) => {
    window.location.hash = `#${next}`;
    setRoute(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const updateProfile = (patch: Partial<LearnerProfile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem("bandup_profile", JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  const saveFlashcard = (card: Omit<FlashcardItem, "id" | "interval">): boolean => {
    const exists = flashcards.some(
      (c) => c.word.toLowerCase() === card.word.toLowerCase()
    );
    if (exists) return false;
    setFlashcards((prev) => [
      {
        ...card,
        id: `fc-${Date.now()}`,
        interval: "New (1d)",
      },
      ...prev,
    ]);
    return true;
  };

  const sendCoachQuestion = async (contextName: string, question: string) => {
    const trimmed = question.trim();
    if (!trimmed) return;

    const userMsg: CoachMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };

    setCoachMessages((prev) => ({
      ...prev,
      [contextName]: [...(prev[contextName] ?? []), userMsg],
    }));

    setCoachLoading(true);
    try {
      const res = await fetch("/api/ai/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          context: contextName,
          question: trimmed,
          learnerProfile: {
            currentLevel: profile.currentLevel,
            targetBand: profile.targetBand,
            estimatedBand: profile.estimatedBand,
            examTrack: profile.examTrack,
          },
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Unable to reach AI Coach.");
      }
      const replyMsg: CoachMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: data.reply ?? "",
      };
      setCoachMessages((prev) => ({
        ...prev,
        [contextName]: [...(prev[contextName] ?? []), replyMsg],
      }));
    } catch (error) {
      const errMsg: CoachMessage = {
        id: `e-${Date.now()}`,
        role: "error",
        text:
          error instanceof Error
            ? error.message
            : "AI Coach encountered an error. Please try again.",
      };
      setCoachMessages((prev) => ({
        ...prev,
        [contextName]: [...(prev[contextName] ?? []), errMsg],
      }));
    } finally {
      setCoachLoading(false);
    }
  };

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        profile,
        updateProfile,
        selectedDuration,
        setSelectedDuration,
        sidebarCollapsed,
        setSidebarCollapsed,
        coachOpen,
        setCoachOpen,
        coachMessages,
        sendCoachQuestion,
        coachLoading,
        flashcards,
        saveFlashcard,
        essayDraft,
        draftSaveStatus,
        setEssayDraft,
        writingIssues,
        setWritingIssues,
        assessment,
        setAssessment,
        selectedAIStudio,
        setSelectedAIStudio,
        listeningStartMode,
        setListeningStartMode,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppStore must be used inside AppProvider");
  return ctx;
}
