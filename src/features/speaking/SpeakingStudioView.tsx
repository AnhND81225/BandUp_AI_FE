import { StudioHeading } from "../../components/layout/StudioHeading";
import { tr } from "../../i18n";
import { AppShell } from "../../components/layout/AppShell";
import { RecordedSpeaking } from "./RecordedSpeaking";
import { useSessionSubject } from "../auth/AuthGate";
import { TextSpeaking } from "./TextSpeaking";
export function SpeakingStudioView() {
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
      <StudioHeading title={tr("Speaking Studio")} subtitle={tr("Recorded turn practice")} />
      <RecordedSpeaking key={subject} />
      <TextSpeaking />
    </AppShell>
  );
}
