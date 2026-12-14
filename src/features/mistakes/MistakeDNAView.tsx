import { StatusBadge } from "../../components/common/StatusBadge";
import { sessionRecovery } from "../../services/recoveryStorage";
import { useEffect, useState } from "react";
import { AppShell } from "../../components/layout/AppShell";
import { useAppStore } from "../../store/useAppStore";
import { useSessionSubject } from "../auth/AuthGate";
import {
  mistakes,
  mistake,
  type Mistake,
  type MistakeDetail,
  type Dashboard,
  type Projection,
} from "../../services/adaptive";
import { lastAttemptKey } from "../../services/ai";
export function MistakeDNAView() {
  const subject = useSessionSubject();
  const { navigate } = useAppStore();
  const [rows, setRows] = useState<Mistake[]>([]);
  const [detail, setDetail] = useState<MistakeDetail | null>(null);
  const [trend, setTrend] = useState<Dashboard["trend"]>([]);
  const [projection, setProjection] = useState<Projection | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState("");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    setError("");
    mistakes(c.signal)
      .then((v) => {
        if (!c.signal.aborted) {
          setRows(v.items);
          setTrend(v.trend);
          setProjection(v.projection);
        }
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      });
    return () => c.abort();
  }, [subject, refresh]);
  useEffect(() => {
    const c = new AbortController();
    setDetail(null);
    if (selected)
      mistake(selected, c.signal)
        .then((v) => {
          if (!c.signal.aborted) setDetail(v);
        })
        .catch((e) => {
          if (!c.signal.aborted) setError(e.message);
        });
    return () => c.abort();
  }, [selected, subject, refresh]);
  return (
    <AppShell coachContext="Mistake DNA">
      <header className="flex flex-col gap-md">
        <span className="text-primary font-label">MY PROGRESS · EVIDENCE</span>
        <h1 className="font-headline text-headline-lg">Mistake DNA</h1>
        <p>
          Patterns from your accepted assessments. Assisted correction starts repair; independent
          fresh tasks verify it.
        </p>
        <p role="status">
          {projection?.asOf
            ? `Updated ${new Date(projection.asOf).toLocaleString()}`
            : "No assessed evidence yet."}
        </p>
        <div className="flex gap-lg">
          <label>
            Skill{" "}
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="ui-control bg-surface border border-border p-sm rounded"
            >
              <option value="all">All skills</option>
              {[...new Set(rows.map((r) => r.skillId))].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <button className="ui-button" onClick={() => setRefresh((n) => n + 1)}>
            Refresh saved evidence
          </button>
        </div>
        {error ? <p role="alert">{error}</p> : null}
      </header>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl mt-xl">
        <section className="lg:col-span-5 flex flex-col gap-md">
          {rows
            .filter((m) => filter === "all" || m.skillId === filter)
            .map((m) => (
              <button
                key={m.id}
                aria-expanded={selected === m.id}
                onClick={() => setSelected(m.id)}
                className="ui-select-card text-left bg-surface border border-border rounded-lg p-xl flex flex-col gap-sm"
              >
                <span className="font-title text-title-lg">
                  {m.patternKey.replaceAll("_", " ")}
                </span>
                <span>
                  {m.skillId} · <StatusBadge state={m.state} />
                </span>
                <span>
                  {m.attemptCount} distinct attempt(s) · {m.independentAttemptCount} independent
                </span>
                {m.provisionalOccurrences ? (
                  <span className="text-on-warning-container">
                    Provisional classification · requires review
                  </span>
                ) : null}
                <span>
                  {m.lastSeen ? new Date(m.lastSeen).toLocaleString() : "No active occurrence"}
                </span>
              </button>
            ))}
          {!rows.length ? (
            <p>No recorded mistakes yet. Absence of findings is not proof of mastery.</p>
          ) : null}
        </section>
        <section className="ui-surface lg:col-span-7 bg-surface border border-border rounded-lg p-xl flex flex-col gap-lg">
          <h2 className="font-title text-title-lg">Your evidence</h2>
          {!detail ? (
            <p>Select a pattern to inspect your own submitted evidence.</p>
          ) : (
            <>
              <h3>
                {detail.patternKey} · <StatusBadge state={detail.state} />
              </h3>
              {detail.evidence.map((e) => (
                <article
                  key={e.findingId}
                  className="ui-panel bg-background border border-border rounded-md p-md flex flex-col gap-sm"
                >
                  {e.finding ? (
                    <>
                      <blockquote>
                        <mark className="bg-warning-container text-on-surface">
                          {e.finding.quote}
                        </mark>
                      </blockquote>
                      <p>{e.finding.explanation}</p>
                      <button
                        className="ui-button text-primary text-left"
                        onClick={() => {
                          sessionRecovery.setItem(lastAttemptKey(subject), e.attemptId);
                          navigate("assessment", {
                            attempt: e.attemptId,
                            evaluation: e.evaluationId,
                          });
                        }}
                      >
                        Open assessment and correction
                      </button>
                    </>
                  ) : (
                    <p>Evidence is saved, but its current sources could not be verified.</p>
                  )}
                  <p>
                    {new Date(e.submittedAt).toLocaleString()}
                    {e.provisional ? " · provisional AI finding" : " · reviewed objective evidence"}
                  </p>
                </article>
              ))}
              {detail.transfers.map((t) => (
                <p key={t.id}>Independent transfer due {new Date(t.dueAt).toLocaleString()}</p>
              ))}
              <button
                className="ui-button text-primary text-left"
                onClick={() => navigate("today")}
              >
                Check today's reviewed transfer tasks
              </button>
            </>
          )}
        </section>
      </div>
      <section className="ui-surface mt-xl bg-surface border border-border rounded-lg p-xl">
        <h2 className="font-title text-title-lg">Dated evidence trend</h2>
        <p>
          Counts reflect submitted assessments, not inferred improvement on days without practice.
        </p>
        <div className="overflow-x-auto">
          <table className="ui-table w-full text-left mt-md">
            <thead>
              <tr>
                <th>Study date</th>
                <th>Assessed attempts</th>
                <th>With findings</th>
                <th>Objective coverage</th>
              </tr>
            </thead>
            <tbody>
              {trend.map((t) => (
                <tr key={t.studyDate}>
                  <td>{t.studyDate}</td>
                  <td>{t.submittedAttemptCount}</td>
                  <td>{t.findingAttemptCount}</td>
                  <td>{t.objectiveMeasuredAttemptCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}
