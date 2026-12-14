import { ArrowRight, RefreshCw, PenLine } from "lucide-react";
import { displayLabel, StatusBadge } from "../../components/common/StatusBadge";
import { useEffect, useState } from "react";
import { recentWriting, type AttemptSummary } from "../../services/practice";
import { routeHash } from "../../services/routes";
export function RecentWriting() {
  const [rows, setRows] = useState<AttemptSummary[]>([]),
    [busy, setBusy] = useState(true),
    [error, setError] = useState(""),
    [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    setError("");
    setRows([]);
    recentWriting(controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setRows(value);
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setError(error instanceof Error ? error.message : "Saved work could not be loaded.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [refresh]);
  return (
    <section aria-label="Saved writing work" className="ui-surface px-lg pb-lg pt-md">
      <div className="ui-section-head">
        <h2>Continue learning</h2>
        <button
          type="button"
          disabled={busy}
          className="ui-button ui-ghost"
          aria-label="Refresh saved writing"
          onClick={() => setRefresh((n) => n + 1)}
        >
          <RefreshCw size={16} aria-hidden /> Refresh
        </button>
      </div>
      {busy ? (
        <p role="status">Loading saved writing…</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : !rows.length ? (
        <p className="ui-muted">Choose a task below. Your saved work will appear here.</p>
      ) : (
        <>
          <p className="ui-muted text-body-sm mb-md">
            Only work saved to your account appears here. Unsynced edits stay on this device.
          </p>
          {rows.map((row) => (
            <article key={row.id} className="ui-list-row">
              <div className="flex items-center gap-md min-w-0">
                <span className="ui-emblem">
                  <PenLine size={19} aria-hidden />
                </span>
                <div className="min-w-0 break-words">
                  <h3>{row.title}</h3>
                  <p className="ui-meta">
                    <StatusBadge state={row.state} />
                    {row.track} · {displayLabel(row.mode)}
                    <time dateTime={row.startedAt}>
                      {new Date(row.startedAt).toLocaleString(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </time>
                  </p>
                </div>
              </div>
              <div className="ui-actions">
                <a
                  className={row.state === "DRAFT" ? "ui-button bg-primary" : "ui-button"}
                  href={routeHash(
                    row.contentType === "WRITING_TASK_1" ? "writing-task1" : "writing-studio",
                    { attempt: row.id },
                  )}
                >
                  {row.state === "DRAFT" ? "Resume draft" : "Open saved response"}
                  <ArrowRight size={16} aria-hidden />
                </a>
                {row.state === "SUBMITTED" ? (
                  <a className="ui-button" href={routeHash("assessment", { attempt: row.id })}>
                    View saved feedback
                  </a>
                ) : null}
              </div>
            </article>
          ))}
        </>
      )}
    </section>
  );
}
