import { lazy, Suspense } from "react";
import { ClickEffectLayer } from "./components/common/ClickEffectLayer";
import { AIStudioView } from "./features/ai-studio/AIStudioView";
import { AssessmentFeedbackView } from "./features/assessment/AssessmentFeedbackView";
import { TodayDashboard } from "./features/dashboard/TodayDashboard";
import { DiagnosticView } from "./features/diagnostic/DiagnosticView";
import { ExamCenterView } from "./features/exam/ExamCenterView";
import { KnowledgeHubView } from "./features/knowledge/KnowledgeHubView";
import { LearningHubView } from "./features/learning/LearningHubView";
import { ListeningStudioView } from "./features/listening/ListeningStudioView";
import { MistakeDNAView } from "./features/mistakes/MistakeDNAView";
import { OnboardingView } from "./features/onboarding/OnboardingView";
import { ReadingStudioView } from "./features/reading/ReadingStudioView";
import { LearningSessionView } from "./features/session/LearningSessionView";
import { SettingsView } from "./features/settings/SettingsView";
import { SkillTreeView } from "./features/skill-tree/SkillTreeView";
import { SpeakingStudioView } from "./features/speaking/SpeakingStudioView";
import { WritingStudioView } from "./features/writing/WritingStudioView";
import { AppProvider, useAppStore } from "./store/useAppStore";
import { AuthGate } from "./features/auth/AuthGate";

const AdminConsoleView = lazy(() =>
  import("./features/admin/AdminConsoleView").then((module) => ({ default: module.AdminConsoleView }))
);

function BandUpRouter() {
  const { route } = useAppStore();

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
      return <WritingStudioView key={route} />;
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
      return (
        <Suspense fallback={<p role="status" className="p-xl">Loading Admin Console...</p>}>
          <AdminConsoleView />
        </Suspense>
      );
    case "settings":
      return <SettingsView />;
    case "today":
    default:
      return <TodayDashboard />;
  }
}

export default function App() {
  return (
    <AuthGate><AppProvider>
      <ClickEffectLayer />
      <BandUpRouter />
    </AppProvider></AuthGate>
  );
}
