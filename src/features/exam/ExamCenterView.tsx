import { ArrowRight, RefreshCw, FileCheck2, LockKeyhole } from "lucide-react";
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
        if (abort.signal.aborted) return;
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
      coachInsightBody="Review saved feedback and practise corrections."
      coachPlaceholder="Ask about a saved task"
    >
      <header className="ui-section-head">
        <div>
          <h1 className="font-headline text-headline-lg">Exam Center</h1>
          <p className="ui-muted mt-xs">Review your writing feedback and practise again.</p>
        </div>
        <button className="ui-button bg-primary" onClick={() => navigate("learning-hub")}>
          Choose writing practice <ArrowRight size={16} aria-hidden />
        </button>
      </header>
      <section className="ui-surface p-lg">
        <div className="ui-section-head">
          <h2>Saved writing assessments</h2>
          <button
            className="ui-button ui-ghost"
            disabled={!loaded && !error}
            onClick={() => {
              setError("");
              setLoaded(false);
              setRetry((n) => n + 1);
            }}
          >
            <RefreshCw size={16} aria-hidden />
            Refresh history
          </button>
        </div>
        {!loaded && !error ? <p role="status">Loading history…</p> : null}
        {error ? <p role="alert">{error}</p> : null}
        {loaded && !rows.length ? (
          <div className="ui-empty">
            <span className="ui-emblem">
              <FileCheck2 size={20} aria-hidden />
            </span>
            <h3 className="text-title-md">No submitted writing assessments yet.</h3>
            <p>Submit a writing task to see your feedback here.</p>
          </div>
        ) : null}
        {rows.map((row) => (
          <article key={row.id} className="ui-list-row">
            <div>
              <h3>Writing assessment · {new Date(row.createdAt).toLocaleString()}</h3>
              <p className="ui-meta">
                <StatusBadge state={row.status} /> {row.rubricVersion} · Evaluation {row.revision}
              </p>
            </div>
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
      </section>
      <aside className="ui-actions ui-muted">
        <LockKeyhole size={16} aria-hidden />
        Full IELTS mock exams are not available yet.
      </aside>
    </AppShell>
  );
}
