import { tr } from "../../i18n";
import { GrammarLink } from "../knowledge/Grammar";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import { attempts, patternLabel, skillLabel } from "./labels";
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
  return <MistakeHistory key={subject} subject={subject} />;
}

function MistakeHistory({ subject }: { subject: string }) {
  const { navigate } = useAppStore();
  const [rows, setRows] = useState<Mistake[]>([]);
  const [loading, setLoading] = useState(true);
  const [detailError, setDetailError] = useState("");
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
    setLoading(true);
    mistakes(c.signal)
      .then((v) => {
        if (!c.signal.aborted) {
          setRows(v.items);
          setFilter((old) => (v.items.some((m) => m.skillId === old) ? old : "all"));
          setTrend(v.trend);
          setProjection(v.projection);
        }
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!c.signal.aborted) setLoading(false);
      });
    return () => c.abort();
  }, [refresh]);
  const visible = rows.filter((m) => filter === "all" || m.skillId === filter);
  const active = visible.find((m) => m.id === selected) ?? visible[0];
  useEffect(() => {
    const c = new AbortController();
    setDetail(null);
    setDetailError("");
    if (active)
      mistake(active.id, c.signal)
        .then((v) => {
          if (!c.signal.aborted) setDetail(v);
        })
        .catch((e) => {
          if (!c.signal.aborted) setDetailError(e.message);
        });
    return () => c.abort();
  }, [active]);
  return (
    <AppShell coachContext="Mistake DNA">
      <header className="flex flex-wrap items-center justify-between gap-md">
        <div>
          <h1 className="font-headline text-headline-lg">{tr("Mistake DNA")}</h1>
          <small role="status" className="text-on-surface-variant">
            {loading
              ? "Loading evidence…"
              : projection?.asOf
                ? `Updated ${new Date(projection.asOf).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}`
                : null}
          </small>
        </div>
        <div className="flex flex-wrap items-center gap-sm max-w-full">
          <label className="min-w-0 max-w-full">
            <span className="sr-only">{tr("Skill")}</span>
            <select
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setSelected("");
              }}
              className="ui-control max-w-full bg-surface border border-border px-md rounded-full"
            >
              <option value="all">{tr("All skills")}</option>
              {[...new Set(rows.map((r) => r.skillId))].map((s) => (
                <option key={s} value={s}>
                  {skillLabel(s)}
                </option>
              ))}
            </select>
          </label>
          <button
            className="ui-button self-end"
            disabled={loading}
            onClick={() => setRefresh((n) => n + 1)}
          >
            {tr("Refresh")}
          </button>
        </div>
      </header>
      {error && <p role="alert">{error}</p>}
      <div className="@container ui-surface w-full">
        <div className="grid rounded-[inherit] @2xl:grid-cols-[35%_minmax(0,1fr)]">
          <section
            aria-label={tr("Patterns")}
            className="min-w-0 p-md @2xl:p-lg bg-[#f7f7fc] rounded-t-[inherit] @2xl:rounded-tr-none @2xl:rounded-bl-[inherit]"
          >
            <h2 className="font-title text-title-lg mb-md">
              {tr("Patterns")}{" "}
              <span className="text-primary">{!loading && !error && visible.length}</span>
            </h2>
            <div className="grid grid-cols-2 @2xl:grid-cols-1 gap-sm">
              {visible.map((m) => (
                <button
                  key={m.id}
                  aria-pressed={active?.id === m.id}
                  aria-controls="mistake-evidence"
                  onClick={(event) => {
                    setSelected(m.id);
                    const evidence = document.getElementById("mistake-evidence");
                    if (
                      evidence &&
                      evidence.getBoundingClientRect().top >
                        event.currentTarget.getBoundingClientRect().bottom
                    ) {
                      evidence.focus({ preventScroll: true });
                      evidence.scrollIntoView({ block: "start" });
                    }
                  }}
                  className="ui-select-card text-left bg-surface border border-border rounded-lg p-sm @2xl:p-md flex flex-col gap-xs aria-pressed:bg-[#E9E5F4] aria-pressed:border-[#6B55CD] [overflow-wrap:anywhere]"
                >
                  <span className="font-semibold">{patternLabel(m.patternKey)}</span>
                  <span className="text-on-surface-variant text-sm">{skillLabel(m.skillId)}</span>
                  <span className="hidden @2xl:flex items-center gap-sm flex-wrap text-sm">
                    <StatusBadge state={m.state} /> {attempts(m.attemptCount)}
                  </span>
                </button>
              ))}
              {!loading && !error && !rows.length ? (
                <p className="col-span-full">
                  {tr("No recorded mistakes yet. Absence of findings is not proof of mastery.")}
                </p>
              ) : null}
            </div>
          </section>
          <section
            id="mistake-evidence"
            tabIndex={-1}
            aria-label={tr("Your evidence")}
            className="scroll-mt-20 min-w-0 [overflow-wrap:anywhere] p-md @2xl:p-xl flex flex-col gap-md"
          >
            {detailError ? (
              <p role="alert">{detailError}</p>
            ) : !detail || detail.id !== active?.id ? (
              <p role="status">
                {active || loading ? "Loading details…" : tr("No evidence to display.")}
              </p>
            ) : (
              <>
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-sm">
                    <h2 className="font-title text-title-lg">{patternLabel(detail.patternKey)}</h2>
                    <StatusBadge state={detail.state} />
                  </div>
                  <p className="mt-xs text-sm text-on-surface-variant">
                    {skillLabel(detail.skillId)} · {attempts(detail.attemptCount)} ·{" "}
                    {detail.independentAttemptCount} {tr("independent")}
                  </p>
                </div>
                {!detail.evidence.length && <p>{tr("No evidence to display.")}</p>}
                {detail.evidence.map((e) => (
                  <article
                    key={e.findingId}
                    className="border-t border-border pt-md flex flex-col items-start gap-md"
                  >
                    <p className="text-sm text-on-surface-variant">
                      {e.provisional ? "Provisional AI feedback" : "Reviewed objective evidence"} ·{" "}
                      {new Date(e.submittedAt).toLocaleDateString(undefined, {
                        dateStyle: "medium",
                      })}
                    </p>
                    {e.finding ? (
                      <>
                        <blockquote className="w-full bg-[#FAEDCF] rounded-xl p-md leading-relaxed">
                          <mark className="bg-transparent text-on-surface">{e.finding.quote}</mark>
                        </blockquote>
                        <p className="leading-relaxed">{e.finding.explanation}</p>
                        <ActionPillButton
                          onClick={() => {
                            sessionRecovery.setItem(lastAttemptKey(subject), e.attemptId);
                            navigate("assessment", {
                              attempt: e.attemptId,
                              evaluation: e.evaluationId,
                            });
                          }}
                        >
                          {tr("Review and correct")}
                        </ActionPillButton>
                      </>
                    ) : (
                      <p>
                        {tr("Evidence is saved, but its current sources could not be verified.")}
                      </p>
                    )}
                  </article>
                ))}
                <GrammarLink
                  skill={
                    ["agreement", "articles", "tense"].includes(detail.patternKey)
                      ? "grammar." + detail.patternKey
                      : detail.skillId
                  }
                />
                {detail.patternKey === "lexical_resource" && (
                  <a className="ui-button" href="#knowledge-hub?study=words">
                    {tr("Practise vocabulary")}
                  </a>
                )}
                {["reading", "listening", "writing", "speaking"].includes(
                  detail.skillId.split(".")[0],
                ) && (
                  <a
                    className="ui-button self-start"
                    href={"#" + detail.skillId.split(".")[0] + "-studio"}
                  >
                    {tr("Practise")} {skillLabel(detail.skillId)}
                  </a>
                )}
                {detail.transfers.map((t) => (
                  <p key={t.id}>
                    {tr("Independent transfer due")} {new Date(t.dueAt).toLocaleString()}
                  </p>
                ))}
                <button
                  className="self-start min-h-11 text-primary font-semibold hover:underline"
                  onClick={() => navigate("today")}
                >
                  {tr("View today’s practice →")}
                </button>
              </>
            )}
          </section>
        </div>
      </div>
      <section className="ui-surface min-w-0 p-md lg:p-xl">
        <h2 className="font-title text-title-lg">{tr("Assessment history")}</h2>
        <p className="text-sm text-on-surface-variant">{tr("Daily totals across all skills.")}</p>
        <div className="lg:hidden">
          {!loading && !trend.length && <p>{tr("No assessment history yet.")}</p>}
          {trend.map((t) => (
            <article key={t.studyDate} className="border-t border-border mt-md pt-md">
              <h3>{t.studyDate}</h3>
              <dl className="grid grid-cols-[1fr_auto] gap-sm">
                <dt>{tr("Assessed attempts")}</dt>
                <dd>{t.submittedAttemptCount}</dd>
                <dt>{tr("With findings")}</dt>
                <dd>{t.findingAttemptCount}</dd>
                <dt>{tr("Objective coverage")}</dt>
                <dd>{t.objectiveMeasuredAttemptCount}</dd>
              </dl>
            </article>
          ))}
        </div>
        <div className="overflow-x-auto hidden lg:block">
          <table className="ui-table w-full text-left mt-md">
            <thead>
              <tr>
                <th>{tr("Study date")}</th>
                <th>{tr("Assessed attempts")}</th>
                <th>{tr("With findings")}</th>
                <th>{tr("Objective coverage")}</th>
              </tr>
            </thead>
            <tbody>
              {!loading && !trend.length && (
                <tr>
                  <td colSpan={4}>{tr("No assessment history yet.")}</td>
                </tr>
              )}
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
