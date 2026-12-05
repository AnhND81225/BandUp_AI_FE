import { AppShell } from "../../components/layout/AppShell";
import { OwnedConversation } from "../ai-studio/OwnedConversation";
export function SpeakingStudioView() {
  return (
    <AppShell
      coachContext="Speaking Studio"
      coachInsightTitle="Text practice"
      coachInsightBody="Audio practice follows in a later milestone."
      coachPlaceholder="Ask about your selected task"
      coachInputLabel="Ask Coach"
    >
      <h1 className="font-headline text-headline-lg">Speaking Studio</h1>
      <OwnedConversation speaking />
    </AppShell>
  );
}
