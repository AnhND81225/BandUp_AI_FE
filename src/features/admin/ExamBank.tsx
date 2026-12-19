import { tr } from "../../i18n";
import { useEffect, useState, type FormEvent } from "react";
import type { Revision } from "./ContentAdminView";
import { useSessionSubject } from "../auth/AuthGate";
import { api } from "../../services/api";
import type { Blueprint } from "../exam/TimedExam";
import { StatusBadge } from "../../components/common/StatusBadge";

export function ExamBank({
  items,
  review,
  publish,
}: {
  items: Revision[];
  review: boolean;
  publish: boolean;
}) {
  const [full, setFull] = useState(false);
  const actor = useSessionSubject();
  const [rows, setRows] = useState<Blueprint[]>([]),
    [refresh, setRefresh] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const root = "/admin/content/exams";
  useEffect(() => {
    const c = new AbortController();
    setBusy(true);
    setError("");
    api<Blueprint[]>(root, { signal: c.signal })
      .then((data) => {
        if (!c.signal.aborted) setRows(data);
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!c.signal.aborted) setBusy(false);
      });
    return () => c.abort();
  }, [refresh]);
  async function act(path: string, state: string, data?: Record<string, FormDataEntryValue>) {
    setBusy(true);
    setError("");
    try {
      const result = await api<{ state: string }>(root + path, {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify(data ?? {}),
      });
      if (result.state !== state) throw new Error("Refresh exams to check this change.");
      setRefresh((n) => n + 1);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  async function approve(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      const sections = await Promise.all(
        (full ? ["listening", "reading", "writing", "discussion"] : ["listening", "reading"]).map(
          async (key) => {
            const item = items.find((row) => row.id === body[key]);
            if (!item?.item_id) throw new Error("Refresh the section list.");
            const detail = await api<Revision & { body: { minutes: number } }>(
              `/admin/content/items/${item.item_id}/versions/${item.id}`,
            );
            const minutes = detail.body?.minutes;
            if (
              detail.id !== item.id ||
              detail.state !== "PUBLISHED" ||
              detail.type !==
                (["writing", "discussion"].includes(key) ? "WRITING_TASK_2" : key.toUpperCase()) ||
              !Number.isInteger(minutes) ||
              minutes < 1
            )
              throw new Error("Refresh the published revisions before reviewing.");
            return {
              label: `${detail.title} (v${detail.revision}, ${minutes} min)`,
              minutes: key === "discussion" ? 4 : minutes,
              track: detail.track,
            };
          },
        ),
      );
      const [listening] = sections;
      if (full && body.writing === body.discussion)
        throw new Error("Select a different topic for Speaking.");
      if (!listening.track || sections.some((s) => s.track !== listening.track))
        throw new Error("Choose sections from the same track.");
      if (
        confirm(
          `Confirm independent review for ${listening.track}?\n${sections.map((s, i) => (i === 3 ? "4. Oral discussion (4 minutes) using " + s.label : i + 1 + ". " + s.label)).join("\n")}\nShared time limit of ${sections.reduce((n, s) => n + s.minutes, 0)} minutes.`,
        )
      )
        return await act("/review", "REVIEWED", body);
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }
  return (
    <section className="ui-panel reading-bank bank-stack" aria-label={tr("Exam blueprints")}>
      <div className="bank-row">
        <h3>{tr("Exam blueprints")}</h3>
        <button className="ui-button" disabled={busy} onClick={() => setRefresh((n) => n + 1)}>
          {tr("Refresh exams")}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {review && (
        <details>
          <summary className="ui-button cursor-pointer">{tr("Review a timed exam")}</summary>
          <form onSubmit={approve}>
            <fieldset className="bank-stack" disabled={busy}>
              <p>
                Preview each published revision in its bank first. All sections share one timer. For
                Speaking, review a distinct Task 2 prompt for use as a four-minute oral discussion
                topic.
              </p>
              <label>
                {tr("Exam title")}
                <input required name="title" maxLength={160} />
              </label>
              <label>
                <input type="checkbox" checked={full} onChange={(e) => setFull(e.target.checked)} />{" "}
                Include Writing and recorded Speaking
              </label>
              {(full
                ? ["LISTENING", "READING", "WRITING", "DISCUSSION"]
                : ["LISTENING", "READING"]
              ).map((type) => (
                <label key={type}>
                  {type === "LISTENING"
                    ? "Listening revision"
                    : type === "READING"
                      ? "Reading revision"
                      : type === "WRITING"
                        ? "Writing revision"
                        : "Speaking discussion topic"}
                  <select name={type.toLowerCase()} required defaultValue="">
                    <option value="">{tr("Choose a published revision")}</option>
                    {items
                      .filter(
                        (i) =>
                          i.type ===
                            (["WRITING", "DISCUSSION"].includes(type) ? "WRITING_TASK_2" : type) &&
                          i.state === "PUBLISHED" &&
                          i.author_id !== actor,
                      )
                      .map((i) => (
                        <option value={i.id} key={i.id}>
                          {i.title} · {i.track} · v{i.revision} · {i.id.slice(0, 8)}
                        </option>
                      ))}
                  </select>
                </label>
              ))}
              <label>
                {tr("Review evidence")}
                <textarea name="evidence" required maxLength={1000} />
              </label>
              <button className="ui-button" type="submit">
                {tr("Confirm exam review")}
              </button>
            </fieldset>
          </form>
        </details>
      )}
      {rows.map((row) => (
        <article key={row.id} className="bank-stack">
          <div>
            <strong>{row.title}</strong> · {row.track} · {row.minutes} {tr("min")}{" "}
            <StatusBadge state={row.state} />
          </div>
          <p>{row.sections.map((r) => r.title + " · " + r.versionId.slice(0, 8)).join(" → ")}</p>
          <p>{row.evidence}</p>
          {publish && row.state !== "RETIRED" && (
            <button
              className="ui-button"
              disabled={busy}
              onClick={() => {
                const add = row.state === "REVIEWED";
                if (confirm((add ? "Publish " : "Retire ") + row.title + "?"))
                  void act(
                    "/" + row.id + (add ? "/publish" : "/retire"),
                    add ? "PUBLISHED" : "RETIRED",
                  );
              }}
            >
              {row.state === "REVIEWED" ? "Publish exam" : "Retire exam"}
            </button>
          )}
        </article>
      ))}
    </section>
  );
}
