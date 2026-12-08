import { AppShell } from "../../components/layout/AppShell";
import { RecordedSpeaking } from "./RecordedSpeaking";
import { useSessionSubject } from "../auth/AuthGate";
import { OwnedConversation } from "../ai-studio/OwnedConversation";
export function SpeakingStudioView() {
  const subject = useSessionSubject();
  return (
    <AppShell
      coachContext="Speaking Studio"
      coachInsightTitle="Recorded turn practice"
      coachInsightBody="Review your transcript before requesting provisional language feedback. Pronunciation and official band scores are unavailable."
      coachPlaceholder="Ask about your selected task"
      coachInputLabel="Ask Coach"
    >
      <h1 className="font-headline text-headline-lg">Speaking Studio</h1>
      <RecordedSpeaking key={subject} />
      <OwnedConversation speaking />
    </AppShell>
  );
}
