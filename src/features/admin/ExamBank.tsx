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
      const [listening, reading] = await Promise.all(
        ["listening", "reading"].map(async (key) => {
          const item = items.find((row) => row.id === body[key]);
          if (!item?.item_id) throw new Error("Refresh the section list.");
          const detail = await api<Revision & { body: { minutes: number } }>(
            `/admin/content/items/${item.item_id}/versions/${item.id}`,
          );
          const minutes = detail.body?.minutes;
          if (
            detail.id !== item.id ||
            detail.state !== "PUBLISHED" ||
            detail.type !== key.toUpperCase() ||
            !Number.isInteger(minutes) ||
            minutes < 1
          )
            throw new Error("Refresh the published revisions before reviewing.");
          return {
            label: `${detail.title} (v${detail.revision}, ${minutes} min)`,
            minutes,
            track: detail.track,
          };
        }),
      );
      if (!listening.track || listening.track !== reading.track)
        throw new Error("Choose two sections from the same track.");
      if (
        confirm(
          `Confirm independent review for ${listening.track}?\n1. ${listening.label}\n2. ${reading.label}\nShared time limit of ${listening.minutes + reading.minutes} minutes.`,
        )
      )
        return await act("/review", "REVIEWED", body);
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  }
  return (
    <section className="ui-panel reading-bank bank-stack" aria-label="Exam blueprints">
      <div className="bank-row">
        <h3>Exam blueprints</h3>
        <button className="ui-button" disabled={busy} onClick={() => setRefresh((n) => n + 1)}>
          Refresh exams
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {review && (
        <details>
          <summary className="ui-button cursor-pointer">Review a timed exam</summary>
          <form onSubmit={approve}>
            <fieldset className="bank-stack" disabled={busy}>
              <p>
                Preview each published revision in its bank first. Listening comes first. Both
                sections share the sum of their practice times.
              </p>
              <label>
                Exam title
                <input required name="title" maxLength={160} />
              </label>
              {["LISTENING", "READING"].map((type) => (
                <label key={type}>
                  {type === "LISTENING" ? "Listening revision" : "Reading revision"}
                  <select name={type.toLowerCase()} required defaultValue="">
                    <option value="">Choose a published revision</option>
                    {items
                      .filter(
                        (i) => i.type === type && i.state === "PUBLISHED" && i.author_id !== actor,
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
                Review evidence
                <textarea name="evidence" required maxLength={1000} />
              </label>
              <button className="ui-button" type="submit">
                Confirm exam review
              </button>
            </fieldset>
          </form>
        </details>
      )}
      {rows.map((row) => (
        <article key={row.id} className="bank-stack">
          <div>
            <strong>{row.title}</strong> · {row.track} · {row.minutes} min{" "}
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
