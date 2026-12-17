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
      coachInsightTitle="Recorded turn practice"
      coachInsightBody="Review your transcript before requesting provisional language feedback. Pronunciation and official band scores are unavailable."
    >
      <h1 className="font-headline text-headline-lg">Speaking Studio</h1>
      <RecordedSpeaking key={subject} />
      <TextSpeaking />
    </AppShell>
  );
}
