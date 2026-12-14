import { ActionPillButton } from "../../components/common/ActionPillButton";
import { BookOpen, Headphones } from "lucide-react";
import { AppShell } from "../../components/layout/AppShell";
import { useAppStore } from "../../store/useAppStore";
export function UnavailableFeature({ feature }: { feature: "Reading" | "Listening" }) {
  const { navigate } = useAppStore();
  return (
    <AppShell
      coachContext={`${feature} Studio`}
      coachInsightTitle="Available learning"
      coachInsightBody="Continue reviewed Writing practice or open the Knowledge Hub."
    >
      <h1 className="font-headline text-headline-lg">{feature} Studio</h1>
      <section className="ui-surface ui-empty">
        <span className="ui-emblem">
          {feature === "Reading" ? (
            <BookOpen size={20} aria-hidden />
          ) : (
            <Headphones size={20} aria-hidden />
          )}
        </span>
        <h2 className="font-title text-title-lg">{feature} practice is unavailable</h2>
        <p>Keep learning with writing tasks or explore the Knowledge Hub.</p>
        <div className="ui-actions">
          <ActionPillButton
            type="button"

            onClick={() => navigate("learning-hub")}
          >
            Choose writing practice
          </ActionPillButton>
          <button
            type="button"
            className="ui-button self-start"
            onClick={() => navigate("knowledge-hub")}
          >
            Open reviewed knowledge
          </button>
        </div>
      </section>
    </AppShell>
  );
}
