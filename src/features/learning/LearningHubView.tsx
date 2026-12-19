import { PracticeHubView } from "./PracticeHubView";
import { tr } from "../../i18n";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import "./hubs.css";
import { Clock3, FileText } from "lucide-react";
import { displayLabel } from "../../components/common/StatusBadge";
import { RecentWriting } from "./RecentWriting";
import { sessionRecovery } from "../../services/recoveryStorage";
import { useEffect, useRef, useState } from "react";
import { AppShell } from "../../components/layout/AppShell";
import { catalog, type CatalogItem } from "../../services/content";
import { useAppStore } from "../../store/useAppStore";
import { useSessionSubject } from "../auth/AuthGate";

export function LearningHubView() {
  const { locationKey, vietnamese: vi } = useAppStore();
  const writing = new URLSearchParams(locationKey.split("?")[1]).get("skill") === "writing";
  return (
    <AppShell
      coachContext="Learning Hub"
      coachInsightTitle={vi ? "Chọn kỹ năng" : "Choose a skill"}
      coachInsightBody={
        vi ? "Chọn kỹ năng để xem các đề luyện tập." : "Choose a skill to see its practice tasks."
      }
    >
      <section className="hub-page">
        <PracticeHubView writing={writing} lang={vi ? "vi" : "en"} />
        {writing && <WritingLibrary />}
      </section>
    </AppShell>
  );
}

function WritingLibrary() {
  const { profile, navigate, vietnamese: vi, setSelectedAIStudio } = useAppStore();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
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
    <>
      {" "}
      <div className="ui-section-head">
        <h2 ref={heading} tabIndex={-1} id="writing-library">
          {vi ? "Đề viết" : "Writing tasks"}
        </h2>
        <div className="ui-filters" role="group" aria-label={tr("Task type filters")}>
          {[
            ["", vi ? "Tất cả đề viết" : "All writing"],
            ["WRITING_TASK_1", "Task 1"],
            ["WRITING_TASK_2", "Task 2"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={type === value}
              disabled={loading}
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
            {vi ? "Tải lại" : "Reload catalog"}
          </button>
        </div>
      ) : null}
      {loading ? (
        <p role="status" className="brand-loading">
          {vi ? "Đang tải…" : "Loading tasks…"}
        </p>
      ) : null}
      {!loading && !error && !items.length ? (
        <p role="status">{vi ? "Chưa có đề viết phù hợp." : "No writing tasks here yet."}</p>
      ) : null}
      <div className="hub-list">
        {items.map((item) => (
          <article key={item.versionId} data-task={item.type} className="hub-task practice-card">
            <div>
              <h3>{item.title}</h3>
              <div className="ui-meta">
                <span>{displayLabel(item.type)}</span>
                <span>
                  <Clock3 size={16} aria-hidden />
                  {item.minutes} {vi ? "phút" : tr("min")}
                </span>
                <span>
                  <FileText size={16} aria-hidden />
                  {item.minWords}+ {vi ? "từ" : tr("words")}
                </span>
              </div>
              <details>
                <summary>{vi ? "Chi tiết" : "Details"}</summary>
                <p>{item.objective}</p>
                <small>
                  {item.approvalPolicy === "OWNER_APPROVAL" && "Owner-confirmed practice · "}
                  {item.source.label} {tr("· Revision")} {item.revision}
                </small>
              </details>
            </div>
            <ActionPillButton
              type="button"
              onClick={() => {
                setSelectedAIStudio("Writing Coach");
                start(item);
              }}
              aria-label={(vi ? "Làm bài " : "Start ") + item.title}
            >
              {vi ? "Làm bài" : tr("Start")}
            </ActionPillButton>
          </article>
        ))}
      </div>
      {cursor ? (
        <button className="ui-button" type="button" disabled={loading} onClick={more}>
          {vi ? "Xem thêm" : "Load more tasks"}
        </button>
      ) : null}
      <RecentWriting />
    </>
  );
}
