import { StudyLoading } from "../components/common/StudyLoading";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useSessionSubject } from "../features/auth/AuthGate";
import { useLearnerPreferences } from "../hooks/useLearnerPreferences";
import { useSavedCoach } from "../hooks/useSavedCoach";
import { applyLanguage, deviceLanguage } from "../i18n";
import { useLayoutEffect } from "react";
import { logoutSession } from "../services/api";
import { appLocation, routeHash } from "../services/routes";
import type { AppRoute, LearnerProfile, StudyDuration } from "../types/bandup";

type ContextValue = Omit<
  ReturnType<typeof useLearnerPreferences>,
  "profile" | "profileError" | "savedPreferences"
> &
  ReturnType<typeof useSavedCoach> & {
    profile: LearnerProfile;
    route: AppRoute;
    locationKey: string;
    navigate: (route: AppRoute, resources?: Record<string, string>) => void;
    vietnamese: boolean;
    needsLanguage: boolean;
    onboardingIncomplete: boolean;
    goalCompleted: boolean;
    examDateStatus: "NOT_BOOKED" | "SCHEDULED" | "EXPIRED";
    logout: () => Promise<void>;
    selectedDuration: StudyDuration;
    setSelectedDuration: (value: StudyDuration) => void;
    coachOpen: boolean;
    setCoachOpen: (value: boolean) => void;
    selectedAIStudio: string;
    setSelectedAIStudio: (value: string) => void;
    listeningStartMode: "quiz" | "dictation" | "shadowing";
    setListeningStartMode: (value: "quiz" | "dictation" | "shadowing") => void;
  };
const AppContext = createContext<ContextValue | null>(null);
export function AppProvider({ children }: { children: ReactNode }) {
  const subject = useSessionSubject();
  const [locationKey, setLocationKey] = useState(() => window.location.hash);
  const { route } = appLocation(locationKey);
  const preferences = useLearnerPreferences();
  const language = preferences.savedPreferences?.preferredLanguage ?? deviceLanguage();
  useLayoutEffect(() => {
    applyLanguage(language);
  }, [language]);
  useLayoutEffect(() => () => applyLanguage(deviceLanguage()), []);
  const coach = useSavedCoach(subject, locationKey);
  const [sessionChoice, chooseSession] = useState<{
    revision: number;
    subject: string;
    duration: StudyDuration;
  }>();
  const [coachOpen, setCoachOpen] = useState(false);
  const [selectedAIStudio, setSelectedAIStudio] = useState("Writing Coach");
  const [listeningStartMode, setListeningStartMode] = useState<"quiz" | "dictation" | "shadowing">(
    "quiz",
  );
  useEffect(() => {
    const update = () => setLocationKey(window.location.hash);
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const navigate = (next: AppRoute, resources: Record<string, string> = {}) => {
    window.location.hash = routeHash(next, resources);
    setLocationKey(window.location.hash);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  if ((!preferences.profile || !preferences.savedPreferences) && !preferences.profileError)
    return <StudyLoading>Loading your profile…</StudyLoading>;
  if (!preferences.profile || !preferences.savedPreferences)
    return (
      <main className="p-xl" role="status">
        {preferences.profileError ?? "Loading your profile…"}
        {preferences.profileError ? (
          <button className="ui-button" type="button" onClick={() => window.location.reload()}>
            Retry
          </button>
        ) : null}
      </main>
    );
  const { revision, dailyMinutes } = preferences.savedPreferences;
  const selectedDuration =
    sessionChoice?.revision === revision && sessionChoice.subject === subject
      ? sessionChoice.duration
      : (String(dailyMinutes) as StudyDuration);
  const setSelectedDuration = (duration: StudyDuration) =>
    chooseSession({ revision, subject, duration });
  return (
    <AppContext.Provider
      value={{
        ...preferences,
        vietnamese: language === "vi",
        needsLanguage:
          preferences.savedPreferences.preferredLanguage === null &&
          !preferences.savedPreferences.onboardingCompletedAt &&
          !preferences.savedPreferences.onboardingSkippedAt,
        ...coach,
        profile: preferences.profile,
        route,
        locationKey,
        navigate,
        goalCompleted: !!preferences.savedPreferences.onboardingCompletedAt,
        onboardingIncomplete: preferences.savedPreferences.onboardingStatus === "INCOMPLETE",
        examDateStatus: preferences.savedPreferences.examDateStatus,
        logout: logoutSession,
        selectedDuration,
        setSelectedDuration,
        coachOpen,
        setCoachOpen,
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
  const value = useContext(AppContext);
  if (!value) throw new Error("useAppStore must be used inside AppProvider");
  return value;
}
