import { useStudyTime } from "./hooks/useStudyTime";
import { useTranslation } from "react-i18next";
import { appLocation } from "./services/routes";
import { ConnectionStatus } from "./components/common/ConnectionStatus";
import { lazy, Suspense, useEffect, useState } from "react";
import { ClickEffectLayer } from "./components/common/ClickEffectLayer";
const AIStudioView = lazy(() =>
  import("./features/ai-studio/AIStudioView").then((module) => ({ default: module.AIStudioView })),
);
const AssessmentFeedbackView = lazy(() =>
  import("./features/assessment/AssessmentFeedbackView").then((module) => ({
    default: module.AssessmentFeedbackView,
  })),
);
const TodayDashboard = lazy(() =>
  import("./features/dashboard/TodayDashboard").then((module) => ({
    default: module.TodayDashboard,
  })),
);
const DiagnosticView = lazy(() =>
  import("./features/diagnostic/DiagnosticView").then((module) => ({
    default: module.DiagnosticView,
  })),
);
const ExamCenterView = lazy(() =>
  import("./features/exam/ExamCenterView").then((module) => ({ default: module.ExamCenterView })),
);
const KnowledgeHubView = lazy(() =>
  import("./features/knowledge/KnowledgeHubView").then((module) => ({
    default: module.KnowledgeHubView,
  })),
);
const LearningHubView = lazy(() =>
  import("./features/learning/LearningHubView").then((module) => ({
    default: module.LearningHubView,
  })),
);
const legacyPreview = import.meta.env.DEV && import.meta.env.VITE_LEGACY_PREVIEW === "true";
const ListeningStudioView = lazy(() =>
  legacyPreview
    ? import("./features/listening/ListeningStudioView").then((module) => ({
        default: module.ListeningStudioView,
      }))
    : import("./features/reading/ReadingPractice").then((module) => ({
        default: module.ListeningPractice,
      })),
);
const MistakeDNAView = lazy(() =>
  import("./features/mistakes/MistakeDNAView").then((module) => ({
    default: module.MistakeDNAView,
  })),
);
const OnboardingView = lazy(() =>
  import("./features/onboarding/OnboardingView").then((module) => ({
    default: module.OnboardingView,
  })),
);
const ReadingStudioView = lazy(() =>
  legacyPreview
    ? import("./features/reading/ReadingStudioView").then((module) => ({
        default: module.ReadingStudioView,
      }))
    : import("./features/reading/ReadingPractice").then((module) => ({
        default: module.ReadingPractice,
      })),
);
const LearningSessionView = lazy(() =>
  import("./features/session/LearningSessionView").then((module) => ({
    default: module.LearningSessionView,
  })),
);
const SettingsView = lazy(() =>
  import("./features/settings/SettingsView").then((module) => ({ default: module.SettingsView })),
);
const SkillTreeView = lazy(() =>
  import("./features/skill-tree/SkillTreeView").then((module) => ({
    default: module.SkillTreeView,
  })),
);
const SpeakingStudioView = lazy(() =>
  import("./features/speaking/SpeakingStudioView").then((module) => ({
    default: module.SpeakingStudioView,
  })),
);
const CatalogWritingView = lazy(() =>
  import("./features/writing/CatalogWritingView").then((module) => ({
    default: module.CatalogWritingView,
  })),
);
import { AppProvider, useAppStore } from "./store/useAppStore";
const AdminAccessView = lazy(() =>
  import("./features/admin/AdminAccessView").then((module) => ({
    default: module.AdminAccessView,
  })),
);
import { RouteBoundary } from "./components/common/RouteBoundary";
import { AuthGate } from "./features/auth/AuthGate";

function BandUpRouter() {
  useTranslation();
  const { route, locationKey } = useAppStore();
  useStudyTime(locationKey);

  const page = () => {
    switch (route) {
      case "onboarding":
        return <OnboardingView />;
      case "diagnostic":
        return <DiagnosticView />;
      case "learning-hub":
        return <LearningHubView />;
      case "ai-studio":
        return <AIStudioView />;
      case "writing-studio":
      case "writing-task1":
        return <CatalogWritingView key={route} />;
      case "speaking-studio":
        return <SpeakingStudioView />;
      case "reading-studio":
        return <ReadingStudioView />;
      case "listening-studio":
        return <ListeningStudioView />;
      case "mistake-dna":
        return <MistakeDNAView />;
      case "my-progress":
        return <SkillTreeView />;
      case "knowledge-hub":
        return <KnowledgeHubView />;
      case "exam-center":
        return <ExamCenterView />;
      case "learning-session":
        return <LearningSessionView />;
      case "assessment":
        return <AssessmentFeedbackView />;
      case "admin":
        return <AdminAccessView />;
      case "settings":
        return <SettingsView />;
      case "today":
      default:
        return <TodayDashboard />;
    }
  };
  return (
    <RouteBoundary key={route}>
      <Suspense
        fallback={
          <p role="status" className="brand-loading">
            Loading page…
          </p>
        }
      >
        {page()}
      </Suspense>
    </RouteBoundary>
  );
}

function AuthenticatedApp() {
  const [adminRoute, setAdminRoute] = useState(
    () => appLocation(window.location.hash).route === "admin",
  );
  useEffect(() => {
    const update = () => setAdminRoute(appLocation(window.location.hash).route === "admin");
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  // Admin-only accounts must not depend on the LEARNER profile API.
  if (adminRoute)
    return (
      <RouteBoundary key="admin">
        <Suspense
          fallback={
            <p role="status" className="brand-loading">
              Loading Admin…
            </p>
          }
        >
          <AdminAccessView />
        </Suspense>
      </RouteBoundary>
    );
  return (
    <AppProvider>
      <ClickEffectLayer />
      <BandUpRouter />
    </AppProvider>
  );
}
export default function App() {
  return (
    <AuthGate>
      <ConnectionStatus />
      <AuthenticatedApp />
    </AuthGate>
  );
}
