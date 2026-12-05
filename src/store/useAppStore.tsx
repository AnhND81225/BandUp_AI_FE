import { useSessionSubject } from "../features/auth/AuthGate";
import {
  commandKey,
  getThread,
  lastAttemptKey,
  listThreads,
  ownCoach,
  sendMessage,
  waitForJob,
} from "../services/ai";
import { useSavedDraft } from "../hooks/useSavedDraft";
import { api, logoutSession, sessionSignal } from "../services/api";
import {
  displayProfile,
  preferenceBody,
  legacyPreferences,
  type Preferences,
} from "../services/profile";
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
  saveProfile: (patch?: Partial<LearnerProfile>) => Promise<void>;
  completeOnboarding: () => Promise<void>;
  skipOnboarding: () => Promise<void>;
  importLegacyProfile: () => Promise<void>;
  onboardingIncomplete: boolean;
  examDateStatus: Preferences["examDateStatus"];
  logout: () => Promise<void>;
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
  const subject = useSessionSubject();
  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute());
  const [profile, setProfile] = useState<LearnerProfile>({
    ...DEFAULT_PROFILE,
    name: "Learner",
    estimatedBand: "Not assessed",
    officialScore: "None recorded",
    examDate: "",
    daysUntilExam: 0,
    interests: [],
  });
  const [savedPreferences, setSavedPreferences] = useState<Preferences | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [selectedDuration, setSelectedDuration] = useState<StudyDuration>("15");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [coachOpen, setCoachOpen] = useState(true);
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachMessages, setCoachMessages] = useState<Record<string, CoachMessage[]>>({});
  const [flashcards, setFlashcards] = useState<FlashcardItem[]>(INITIAL_FLASHCARDS);
  const {
    text: essayDraft,
    setText: setEssayDraft,
    saveStatus: draftSaveStatus,
  } = useSavedDraft("bandup_draft_task2_v1", DEFAULT_ESSAY_V2);
  const [writingIssues, setWritingIssues] = useState<WritingIssue[]>(DEFAULT_WRITING_ISSUES);
  const [selectedAIStudio, setSelectedAIStudio] = useState("Writing Coach");
  const [listeningStartMode, setListeningStartMode] = useState<"quiz" | "dictation" | "shadowing">(
    "quiz",
  );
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
    setProfile((prev) => ({ ...prev, ...patch }));
  };

  useEffect(() => {
    const controller = new AbortController();
    api<Preferences>("/profile/me", { signal: controller.signal })
      .then((p) => {
        setSavedPreferences(p);
        setProfile({ ...displayProfile(p), name: p.name || "Learner" });
        const next = sessionStorage.getItem("bandup_return_hash");
        sessionStorage.removeItem("bandup_return_hash");
        if (!p.onboardingCompletedAt && !p.onboardingSkippedAt)
          window.location.hash = "#onboarding";
        else if (next && VALID_ROUTES.includes(next.replace(/^#\/?/, "") as AppRoute))
          window.location.hash = next;
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setProfileError(error instanceof Error ? error.message : "Unable to load profile.");
      });
    return () => controller.abort();
  }, []);

  const saveProfile = async (patch: Partial<LearnerProfile> = {}) => {
    if (!savedPreferences) throw new Error("Profile is not loaded.");
    const next = await api<Preferences>("/profile/preferences", {
      method: "PATCH",
      body: JSON.stringify(preferenceBody({ ...profile, ...patch }, savedPreferences)),
    });
    setSavedPreferences(next);
    setProfile(displayProfile(next));
  };
  const completeOnboarding = async () => {
    await saveProfile();
    const next = await api<Preferences>("/profile/onboarding/complete", { method: "POST" });
    setSavedPreferences(next);
  };
  const skipOnboarding = async () => {
    const next = await api<Preferences>("/profile/onboarding/skip", { method: "POST" });
    setSavedPreferences(next);
    setProfile({ ...displayProfile(next), name: next.name || "Learner" });
  };
  const importLegacyProfile = async () => {
    if (!savedPreferences) throw new Error("Profile is not loaded.");
    const raw = localStorage.getItem("bandup_profile");
    if (!raw || raw.length > 16000)
      throw new Error("No supported legacy profile was found in this browser.");
    const preferences = legacyPreferences(raw, savedPreferences);
    const next = await api<Preferences>("/profile/imports", {
      method: "POST",
      body: JSON.stringify({
        source: "bandup_profile",
        schemaVersion: 1,
        consent: true,
        preferences,
      }),
    });
    setSavedPreferences(next);
    setProfile(displayProfile(next));
  };
  const logout = logoutSession;

  const saveFlashcard = (card: Omit<FlashcardItem, "id" | "interval">): boolean => {
    const exists = flashcards.some((c) => c.word.toLowerCase() === card.word.toLowerCase());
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

  useEffect(() => {
    const controller = new AbortController();
    const attemptId = sessionStorage.getItem(lastAttemptKey(subject));
    if (attemptId)
      listThreads(attemptId, controller.signal)
        .then((threads) => {
          const saved = threads.find((t) => t.kind === "COACH");
          return saved ? getThread(saved.id, controller.signal) : null;
        })
        .then((thread) => {
          if (thread && !controller.signal.aborted) {
            const messages = thread.messages.map((m) => ({
              id: m.id,
              role: m.role === "USER" ? ("user" as const) : ("assistant" as const),
              text: m.text,
            }));
            setCoachMessages((prev) => ({ ...prev, ["saved"]: messages }));
          }
        })
        .catch(() => {});
    return () => controller.abort();
  }, [route, subject]);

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
      ["saved"]: [...(prev["saved"] ?? []), userMsg],
    }));

    setCoachLoading(true);
    try {
      const attemptId = sessionStorage.getItem(lastAttemptKey(subject));
      if (!attemptId)
        throw new Error(
          "Open a published writing task first. Coach needs your owned guided practice context.",
        );
      const threadId = await ownCoach(subject, attemptId);
      const saved = await sendMessage(
        threadId,
        trimmed,
        commandKey(`bandup_shell_coach:${encodeURIComponent(subject)}:${threadId}`, trimmed),
      );
      const job = await waitForJob(saved.id, sessionSignal());
      if (job.state !== "COMPLETED" || !job.result)
        throw new Error(
          `${job.errorCode || job.state}. Your message is saved; check reviewed content, quota or service availability.`,
        );
      const data = { reply: job.result.reply };
      const replyMsg: CoachMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: data.reply ?? "",
      };
      setCoachMessages((prev) => ({
        ...prev,
        ["saved"]: [...(prev["saved"] ?? []), replyMsg],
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
        ["saved"]: [...(prev["saved"] ?? []), errMsg],
      }));
    } finally {
      setCoachLoading(false);
    }
  };

  if (!savedPreferences)
    return (
      <main className="p-xl" role="status">
        {profileError ?? "Loading your profile…"}
        {profileError ? (
          <button type="button" onClick={() => window.location.reload()}>
            Retry
          </button>
        ) : null}
      </main>
    );
  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        profile,
        updateProfile,
        saveProfile,
        completeOnboarding,
        skipOnboarding,
        importLegacyProfile,
        onboardingIncomplete: savedPreferences.onboardingStatus === "INCOMPLETE",
        examDateStatus: savedPreferences.examDateStatus,
        logout,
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
