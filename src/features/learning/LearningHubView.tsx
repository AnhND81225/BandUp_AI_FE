import { ActionPillButton } from "../../components/common/ActionPillButton";
import { Clock3, FileText, ChartColumn, NotebookPen } from "lucide-react";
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
      coachInsightBody="Choose a writing task, save your draft and submit it for feedback. Find your study plan in Learning Journey."
      coachPlaceholder="Ask about a task"
    >
      <section className="flex flex-col gap-lg">
        <h1 className="font-headline text-headline-lg">Learning Hub</h1>
        <div
          className="ui-surface p-xl flex flex-wrap gap-md items-center justify-between"
          style={{ background: "#D9E4FA" }}
        >
          <div>
            <h2 className="text-title-lg font-semibold">Reading Studio</h2>
            <p>Find evidence in a passage and save new words.</p>
          </div>
          <ActionPillButton onClick={() => navigate("reading-studio")}>
            Open Reading
          </ActionPillButton>
        </div>
        <div
          className="ui-surface p-xl flex flex-wrap gap-md items-center justify-between"
          style={{ background: "#E9E5F4" }}
        >
          <div>
            <h2 className="text-title-lg font-semibold">Listening Studio</h2>
            <p>Listen, answer questions and practise speaking along.</p>
          </div>
          <ActionPillButton onClick={() => navigate("listening-studio")}>
            Open Listening
          </ActionPillButton>
        </div>
        <RecentWriting />
        <div className="ui-section-head mt-sm">
          <h2>Practice library</h2>
          <div className="ui-filters" role="group" aria-label="Task type filters">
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
                className="ui-button"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {error ? (
          <div role="alert">
            <p>{error}</p>
            <button className="ui-button" type="button" onClick={() => setAttempt((n) => n + 1)}>
              Reload catalog
            </button>
          </div>
        ) : null}
        {loading ? (
          <p role="status" className="brand-loading">
            Loading published tasks…
          </p>
        ) : null}
        {!loading && !error && !items.length ? (
          <p role="status">No tasks match this selection yet. Try another task type.</p>
        ) : null}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
          {items.map((item) => (
            <article
              key={item.versionId}
              className="ui-surface practice-card"
              data-task={item.type}
            >
              <div className="ui-actions">
                {item.type === "WRITING_TASK_1" ? (
                  <span className="ui-emblem task-1">
                    <ChartColumn size={20} aria-hidden />
                  </span>
                ) : (
                  <span className="ui-emblem">
                    <NotebookPen size={20} aria-hidden />
                  </span>
                )}
                <div>
                  <small>
                    {displayLabel(item.type)} · Revision {item.revision}
                  </small>
                  <h3>{item.title}</h3>
                </div>
              </div>
              <p>{item.objective}</p>
              <small>
                {item.approvalPolicy === "OWNER_APPROVAL" && "Owner-confirmed practice · "}
                {item.source.label}
              </small>
              <div className="ui-section-head mt-auto">
                <div className="ui-meta">
                  <span>
                    <Clock3 size={16} aria-hidden />
                    {item.minutes} minutes
                  </span>
                  <span>
                    <FileText size={16} aria-hidden />
                    {item.minWords}+ words
                  </span>
                </div>
                <ActionPillButton
                  type="button"
                  onClick={() => start(item)}
                  aria-label={`Start ${item.title}`}
                >
                  Start
                </ActionPillButton>
              </div>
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
