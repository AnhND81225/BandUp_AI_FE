import { AppShell } from "../../components/layout/AppShell";
import { ROUTES } from "../../services/routes";
import { useAppStore } from "../../store/useAppStore";
export function UnavailableFeature({ feature }: { feature: "Reading" | "Listening" }) {
  const { route, navigate } = useAppStore();
  return (
    <AppShell
      coachContext={`${feature} Studio`}
      coachInsightTitle="Available learning"
      coachInsightBody="Continue reviewed Writing practice or open the Knowledge Hub."
    >
      <h1 className="font-headline text-headline-lg">{feature} Studio</h1>
      <section className="ui-surface bg-surface border border-border rounded-lg p-xl flex flex-col gap-lg">
        <h2 className="font-title text-title-lg">{feature} practice is unavailable</h2>
        <p>{ROUTES[route].note}</p>
        <button
          type="button"
          className="ui-button self-start underline"
          onClick={() => navigate("learning-hub")}
        >
          Choose reviewed writing practice
        </button>
        <button
          type="button"
          className="ui-button self-start underline"
          onClick={() => navigate("knowledge-hub")}
        >
          Open reviewed knowledge
        </button>
      </section>
    </AppShell>
  );
}
