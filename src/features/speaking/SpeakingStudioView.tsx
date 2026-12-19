import { SpeakingTimer } from "./SpeakingTimer";
import { useAppStore } from "../../store/useAppStore";
import { tr } from "../../i18n";
import { AppShell } from "../../components/layout/AppShell";
import { RecordedSpeaking } from "./RecordedSpeaking";
import { useSessionSubject } from "../auth/AuthGate";
import { TextSpeaking } from "./TextSpeaking";
export function SpeakingStudioView() {
  const { vietnamese: vi, selectedAIStudio } = useAppStore();
  const subject = useSessionSubject();
  return (
    <AppShell
      coachContext="Speaking Studio"
      referenceTopic="Speaking fluency"
      coachInsightTitle={tr("Recorded turn practice")}
      coachInsightBody={tr(
        "Review your transcript before requesting provisional language feedback. Pronunciation and official band scores are unavailable.",
      )}
    >
      <SpeakingTimer />
      <details
        onToggle={({ currentTarget }) => {
          if (!currentTarget.open && currentTarget.querySelector('[data-live="true"]'))
            currentTarget.open = true;
        }}
        className="speaking-recordings"
        open={selectedAIStudio === "AI Roleplay"}
      >
        <summary className="cursor-pointer py-3 font-medium">
          {vi ? "Ghi âm và xem lại" : "Record and review"}
        </summary>
        <p className="text-sm mb-4">
          {tr(
            "Private recorded turns, transcript review and grounded language feedback. No pronunciation score or calibrated IELTS band.",
          )}
        </p>
        <RecordedSpeaking key={subject} />
        <TextSpeaking />
      </details>
    </AppShell>
  );
}
