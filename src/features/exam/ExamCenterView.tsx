import { StatusBadge } from "../../components/common/StatusBadge";
import { sessionRecovery } from "../../services/recoveryStorage";
import { useEffect, useState } from "react";
import { AppShell } from "../../components/layout/AppShell";
import { useAppStore } from "../../store/useAppStore";
import { useSessionSubject } from "../auth/AuthGate";
import { assessmentHistory, type Assessment } from "../../services/assessment";
import { lastAttemptKey } from "../../services/ai";
export function ExamCenterView() {
  const { navigate } = useAppStore();
  const subject = useSessionSubject();
  const [rows, setRows] = useState<Assessment[]>([]);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    assessmentHistory(abort.signal)
      .then((value) => {
        setRows(value);
        setLoaded(true);
      })
      .catch((reason) => {
        if (!abort.signal.aborted) setError(reason.message);
      });
    return () => abort.abort();
  }, [retry]);
  return (
    <AppShell
      coachContext="Exam Center"
      coachInsightTitle="Writing assessment history"
      coachInsightBody="Review saved feedback and practise corrections. Full exam simulation follows in a later milestone."
      coachPlaceholder="Ask about a saved task"
    >
      <h1 className="font-headline text-headline-lg">Exam Center</h1>
      <section className="ui-surface bg-surface border border-border rounded-lg p-xl flex flex-col gap-md">
        <h2>Full IELTS Mock</h2>
        <p>
          Full exam simulation is not available yet. Writing practice and its assessment history are
          available separately.
        </p>
        <button className="ui-button" disabled>
          Full Mock · unavailable
        </button>
        <button className="ui-button" onClick={() => navigate("learning-hub")}>
          Choose writing practice
        </button>
      </section>
      <section className="ui-surface bg-surface border border-border rounded-lg p-xl flex flex-col gap-md">
        <h2>Saved writing assessments</h2>
        {!loaded && !error ? <p role="status">Loading history…</p> : null}
        {error ? <p role="alert">{error}</p> : null}
        {loaded && !rows.length ? <p>No submitted writing assessments yet.</p> : null}
        {rows.map((row) => (
          <article key={row.id} className="border-b border-border py-md">
            <h3>
              {row.rubricVersion} · evaluation {row.revision}
            </h3>
            <p>
              {new Date(row.createdAt).toLocaleString()} · <StatusBadge state={row.status} />
            </p>
            <button
              className="ui-button"
              onClick={() => {
                sessionRecovery.setItem(lastAttemptKey(subject), row.attemptId);
                navigate("assessment", { attempt: row.attemptId });
              }}
            >
              View saved feedback
            </button>
          </article>
        ))}
        <button
          className="ui-button"
          onClick={() => {
            setError("");
            setRetry((n) => n + 1);
          }}
        >
          Refresh history
        </button>
      </section>
    </AppShell>
  );
}
