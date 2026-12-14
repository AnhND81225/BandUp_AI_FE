import { StatusBadge } from "../../components/common/StatusBadge";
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
    <section
      aria-label="Saved writing work"
      className="ui-surface border border-border rounded-lg bg-surface p-lg flex flex-col gap-md"
    >
      <h2 className="font-title text-title-lg">Your saved writing</h2>
      <p>
        Resume server-saved work on this device or another signed-in device. Local recovery buffers
        are not server receipts.
      </p>
      {busy ? (
        <p role="status">Loading owned writing attempts…</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : !rows.length ? (
        <p>No saved writing attempts yet. Choose a reviewed task below.</p>
      ) : (
        rows.map((row) => (
          <article key={row.id} className="border-t border-border py-md flex flex-col gap-sm">
            <h3>{row.title}</h3>
            <p>
              <StatusBadge state={row.state} /> · {row.track} · {row.mode.toLowerCase()} ·{" "}
              {new Date(row.startedAt).toLocaleString()}
            </p>
            <div className="flex flex-wrap gap-lg">
              <a
                className="ui-button"
                href={routeHash(
                  row.contentType === "WRITING_TASK_1" ? "writing-task1" : "writing-studio",
                  { attempt: row.id },
                )}
              >
                {row.state === "DRAFT" ? "Resume draft" : "Open saved response"}
              </a>
              {row.state === "SUBMITTED" ? (
                <a className="ui-button" href={routeHash("assessment", { attempt: row.id })}>
                  View saved feedback
                </a>
              ) : null}
            </div>
          </article>
        ))
      )}
      <button
        type="button"
        disabled={busy}
        className="ui-button self-start"
        onClick={() => setRefresh((n) => n + 1)}
      >
        Refresh saved writing
      </button>
    </section>
  );
}
