import { displayLabel } from "../../components/common/StatusBadge";
import { RecentWriting } from "./RecentWriting";
import { sessionRecovery } from "../../services/recoveryStorage";
import { useEffect, useState } from "react";
import { AppShell } from "../../components/layout/AppShell";
import { catalog, type CatalogItem } from "../../services/content";
import { useAppStore } from "../../store/useAppStore";
import { useSessionSubject } from "../auth/AuthGate";

export function LearningHubView() {
  const { profile, navigate } = useAppStore();
  const subject = useSessionSubject();
  const [type, setType] = useState("");
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setItems([]);
    setCursor(null);
    catalog({ track: profile.examTrack, type }, controller.signal)
      .then((page) => {
        if (!controller.signal.aborted) {
          setItems(page.items);
          setCursor(page.nextCursor);
        }
      })
      .catch((reason) => {
        if (!controller.signal.aborted) setError(reason.message || "Unable to load the catalog.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [type, profile.examTrack, attempt]);
  async function more() {
    if (!cursor) return;
    setLoading(true);
    setError("");
    try {
      const page = await catalog({ track: profile.examTrack, type, cursor });
      setItems((previous) => [...previous, ...page.items]);
      setCursor(page.nextCursor);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load more tasks.");
    } finally {
      setLoading(false);
    }
  }
  function start(item: CatalogItem) {
    // Keep the selected reference per verified account. The server revalidates publication/rights.
    sessionRecovery.setItem(
      `bandup_content_selection:${encodeURIComponent(subject)}`,
      JSON.stringify({ id: item.id, versionId: item.versionId }),
    );
    navigate(item.type === "WRITING_TASK_1" ? "writing-task1" : "writing-studio", {
      content: item.id,
      version: item.versionId,
    });
  }
  return (
    <AppShell
      coachContext="Learning Hub"
      coachInsightTitle="Published writing practice"
      coachInsightBody="Choose reviewed Writing practice, then save, submit and inspect persisted feedback. Learning Journey provides your current server-backed learning plan."
      coachPlaceholder="Ask about a task"
    >
      <section className="flex flex-col gap-lg">
        <h1 className="font-headline text-headline-lg">Learning Hub</h1>
        <p>
          Published writing practice · {profile.examTrack}. Numeric IELTS estimates remain
          unavailable until calibration.
        </p>
        <RecentWriting />
        <div className="flex flex-wrap gap-sm" role="group" aria-label="Task type filters">
          {[
            ["", "All writing"],
            ["WRITING_TASK_1", "Writing Task 1"],
            ["WRITING_TASK_2", "Writing Task 2"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={type === value}
              onClick={() => setType(value)}
              className={`ui-button px-lg py-sm rounded border border-border ${type === value ? "bg-primary-container" : "bg-surface"}`}
            >
              {label}
            </button>
          ))}
        </div>
        {error ? (
          <div role="alert">
            <p>{error}</p>
            <button className="ui-button" type="button" onClick={() => setAttempt((n) => n + 1)}>
              Reload catalog
            </button>
          </div>
        ) : null}
        {loading ? <p role="status">Loading published tasks…</p> : null}
        {!loading && !error && !items.length ? (
          <p role="status">
            No reviewed tasks are available for this track yet. Please check back after content
            review.
          </p>
        ) : null}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-xl">
          {items.map((item) => (
            <article
              key={item.versionId}
              className="ui-surface bg-surface border border-border rounded-lg p-xl flex flex-col gap-md"
            >
              <p className="font-label text-label-sm text-primary">
                {displayLabel(item.type)} · Revision {item.revision}
              </p>
              <h2 className="font-title text-title-lg">{item.title}</h2>
              {item.approvalPolicy === "OWNER_APPROVAL" ? (
                <p className="text-body-sm">Owner-confirmed practice</p>
              ) : null}
              <p>{item.objective}</p>
              <p className="text-body-sm text-on-surface-secondary">
                {item.minutes} minutes · {item.minWords} words · {item.source.label}
              </p>
              <button
                type="button"
                onClick={() => start(item)}
                className="ui-button bg-primary text-on-primary rounded px-lg py-sm"
              >
                Start {item.title}
              </button>
            </article>
          ))}
        </div>
        {cursor ? (
          <button className="ui-button" type="button" disabled={loading} onClick={more}>
            Load more tasks
          </button>
        ) : null}
      </section>
    </AppShell>
  );
}
