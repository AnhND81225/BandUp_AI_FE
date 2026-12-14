import { StatusBadge } from "../../components/common/StatusBadge";
import { useEffect, useState } from "react";
import { AppShell } from "../../components/layout/AppShell";
import { useAppStore } from "../../store/useAppStore";
import { useSessionSubject } from "../auth/AuthGate";
import { skills, type Skill, type Projection } from "../../services/adaptive";
export function SkillTreeView() {
  const subject = useSessionSubject();
  const { navigate } = useAppStore();
  const [rows, setRows] = useState<Skill[]>([]);
  const [projection, setProjection] = useState<Projection | null>(null);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    setError("");
    skills(c.signal)
      .then((v) => {
        if (!c.signal.aborted) {
          setRows(v.items);
          setProjection(v.projection);
        }
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      });
    return () => c.abort();
  }, [subject, refresh]);
  return (
    <AppShell coachContext="Skill Tree">
      <header className="flex flex-col gap-md">
        <span className="text-primary font-label">MY PROGRESS</span>
        <h1 className="font-headline text-headline-lg">Skill Tree</h1>
        <p>
          Mastery comes from comparable, reviewed independent evidence. Objective accuracy is
          separate from your IELTS target band.
        </p>
        <p role="status">
          {projection?.asOf
            ? `Evidence as of ${new Date(projection.asOf).toLocaleString()}`
            : "No verified baseline yet."}
        </p>
        <div className="flex gap-lg">
          <button className="ui-button" onClick={() => setRefresh((n) => n + 1)}>
            Refresh evidence
          </button>
          <button className="ui-button text-primary" onClick={() => navigate("diagnostic")}>
            Take a reviewed diagnostic
          </button>
        </div>
        {error ? <p role="alert">{error}</p> : null}
      </header>
      <section className="brand-grid mt-xl grid grid-cols-1 lg:grid-cols-2 gap-xl">
        {rows.map((s) => (
          <article
            key={s.id}
            className="ui-surface bg-surface border border-border rounded-lg p-xl flex flex-col gap-md"
          >
            <div className="flex items-center gap-md">
              <span className="material-symbols-outlined text-primary" aria-hidden="true">
                {s.state === "MASTERED" ? "check_circle" : "account_tree"}
              </span>
              <h2 className="font-title text-title-lg">{s.label}</h2>
            </div>
            {s.parentId ? (
              <p>Part of {rows.find((p) => p.id === s.parentId)?.label || s.parentId}</p>
            ) : null}
            <p>{s.objective}</p>
            <p className="font-label">
              <StatusBadge state={s.state} />
            </p>
            {!s.measurements.length ? (
              <p>Unassessed · no score available.</p>
            ) : (
              s.measurements.map((m) => (
                <div
                  key={m.comparisonKey}
                  className="ui-panel bg-background border border-border rounded-md p-md flex flex-col gap-sm"
                >
                  <p>{m.comparisonKey}</p>
                  <p>
                    <StatusBadge state={m.state} /> · {m.evidenceCount} distinct independent task(s)
                  </p>
                  <p>
                    {m.accuracy === null
                      ? "No supported accuracy"
                      : `${m.correctOpportunities}/${m.totalOpportunities} correct opportunities (${Math.round(m.accuracy * 100)}%)`}
                  </p>
                  <p>{m.reasonCode.replaceAll("_", " ").toLowerCase()}</p>
                  {m.lastAssessedAt ? (
                    <p>Last assessed {new Date(m.lastAssessedAt).toLocaleString()}</p>
                  ) : null}
                </div>
              ))
            )}
            {s.achievements?.map((a) => (
              <p key={a.comparisonKey}>
                Historical gate record: {new Date(a.achievedAt).toLocaleDateString()} ·{" "}
                {a.comparisonKey}. Current evidence is shown above.
              </p>
            ))}
          </article>
        ))}
        {!rows.length ? (
          <p>
            The curriculum will appear after the reviewed task bank is loaded through today's plan.
            No progress has been inferred.
          </p>
        ) : null}
      </section>
    </AppShell>
  );
}
