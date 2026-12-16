import { BookOpenText, ChevronDown, PenLine } from "lucide-react";
import "./skills.css";
import { GrammarLink } from "../knowledge/Grammar";
import { useEffect, useState } from "react";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import { displayLabel, StatusBadge } from "../../components/common/StatusBadge";
import { AppShell } from "../../components/layout/AppShell";
import { dashboard, type Dashboard, type Skill } from "../../services/adaptive";
import { useAppStore } from "../../store/useAppStore";
import { useSessionSubject } from "../auth/AuthGate";
import { patternLabel, skillLabel } from "../mistakes/labels";

export function SkillTreeView() {
  const subject = useSessionSubject();
  return <Progress key={subject} />;
}

function Progress() {
  const { navigate } = useAppStore();
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    setError("");
    setLoading(true);
    dashboard(c.signal)
      .then((v) => {
        if (!c.signal.aborted) setData(v);
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!c.signal.aborted) setLoading(false);
      });
    return () => c.abort();
  }, [refresh]);

  const rows = data?.skills.items ?? [];
  const projection = data?.projection;
  const summary = [
    ["Plan tasks completed", data?.completedTaskCount, "task_alt"],
    [
      "Skills mastered",
      rows.length ? rows.filter((s) => s.state === "MASTERED").length : "—",
      "workspace_premium",
    ],
    [
      "Skills due for review",
      rows.length
        ? rows.filter((s) => s.measurements.some((m) => m.state === "REVIEW_DUE")).length
        : "—",
      "schedule",
    ],
  ] as const;

  return (
    <AppShell coachContext="My Progress">
      <header className="flex flex-wrap items-center justify-between gap-md">
        <div>
          <h1 className="font-headline text-headline-lg">My Progress</h1>
          <p role="status" className="text-sm text-on-surface-variant">
            {loading
              ? "Loading progress…"
              : projection?.asOf
                ? "Updated " +
                  new Date(projection.asOf).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })
                : null}
          </p>
        </div>
        <button className="ui-button" disabled={loading} onClick={() => setRefresh((n) => n + 1)}>
          Refresh
        </button>
      </header>
      {error && (
        <p role="alert">
          {error} {data && "Showing the last saved results."}
        </p>
      )}
      {projection?.status === "PROJECTION_PENDING" && (
        <p role="status">Corrections are still being processed.</p>
      )}
      {projection?.status === "ASSESSMENT_INCOMPLETE" && (
        <p role="status">Some assessment results are incomplete.</p>
      )}
      {data && (
        <div className="@container grid gap-lg min-w-0 [overflow-wrap:anywhere]">
          <section
            aria-label="Progress summary"
            className="brand-grid grid @lg:grid-cols-3 gap-sm @lg:gap-md"
          >
            {summary.map(([label, value, icon]) => (
              <article
                key={label}
                className="ui-surface flex items-center gap-sm p-md @lg:items-start @lg:flex-col @lg:p-lg"
              >
                <div className="flex items-center gap-sm @lg:justify-between flex-1 w-full">
                  <span
                    className="material-symbols-outlined text-primary @lg:order-last"
                    aria-hidden="true"
                  >
                    {icon}
                  </span>
                  <h2 className="font-semibold">{label}</h2>
                </div>
                <strong className="text-xl @lg:text-3xl tabular-nums">{value}</strong>
              </article>
            ))}
          </section>
          <div className="grid @2xl:grid-cols-[1.35fr_1fr] gap-lg">
            <Activity trend={data.trend} />
            <section className="ui-surface flex flex-col items-start p-md @lg:p-xl gap-md">
              <h2 className="font-title text-title-lg">Mistake DNA</h2>
              {data.mistakes.length ? (
                <ul className="w-full">
                  {data.mistakes.slice(0, 3).map((m) => (
                    <li
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-sm border-t border-border py-sm"
                    >
                      <div className="flex-1 min-w-[8rem]">
                        <p className="font-semibold">{patternLabel(m.patternKey)}</p>
                        <p className="text-sm text-on-surface-variant">{skillLabel(m.skillId)}</p>
                      </div>
                      <StatusBadge state={m.state} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-on-surface-variant">No patterns recorded yet.</p>
              )}
              <button
                className="ui-button mt-auto text-primary"
                onClick={() => navigate("mistake-dna")}
              >
                Open Mistake DNA →
              </button>
            </section>
          </div>
          <section className="ui-surface p-md @lg:p-xl">
            <div className="flex flex-wrap justify-between items-center gap-md">
              <div className="flex-1 min-w-[min(100%,16rem)]">
                <h2 className="font-title text-title-lg">Skill Tree</h2>
                <p className="text-sm text-on-surface-variant">
                  Accuracy comes from independent tasks. It does not predict your IELTS band.
                </p>
              </div>
              <ActionPillButton onClick={() => navigate("diagnostic")}>
                Take a diagnostic
              </ActionPillButton>
            </div>
            {!rows.length && (
              <div className="mt-lg border-t border-border pt-md">
                <p>Open today’s plan to load your skills.</p>
                <button className="ui-button mt-sm" onClick={() => navigate("today")}>
                  Today’s plan
                </button>
              </div>
            )}
            {rows.length > 0 && <SkillGroups rows={rows} />}
          </section>
        </div>
      )}
    </AppShell>
  );
}

function Activity({ trend }: Pick<Dashboard, "trend">) {
  const days = trend.slice(0, 7).reverse();
  const max = Math.max(1, ...days.map((t) => t.submittedAttemptCount));
  return (
    <section className="ui-surface p-md @lg:p-xl flex flex-col gap-sm">
      <h2 className="font-title text-title-lg">Assessment activity</h2>
      {!days.length ? (
        <p className="text-on-surface-variant">Your first assessed task will appear here.</p>
      ) : (
        <>
          <p className="text-sm text-on-surface-variant">Assessed attempts by study day</p>
          <ol className="flex items-end justify-around gap-xs mt-auto pt-md">
            {days.map((day) => {
              const date = new Date(day.studyDate + "T00:00:00");
              return (
                <li
                  key={day.studyDate}
                  className="flex flex-col items-center gap-sm flex-1 min-w-0"
                >
                  <strong>{day.submittedAttemptCount}</strong>
                  <span
                    aria-hidden="true"
                    className="bg-primary rounded-t-lg w-3/4 max-w-10"
                    style={{ height: (104 * day.submittedAttemptCount) / max }}
                  />
                  <time
                    dateTime={day.studyDate}
                    aria-label={date.toLocaleDateString(undefined, { dateStyle: "long" })}
                    className="text-xs text-center text-on-surface-variant"
                  >
                    {date.toLocaleDateString("en", { month: "short" })}
                    <br />
                    {date.getDate()}
                  </time>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </section>
  );
}

const reasons: Record<string, string> = {
  INDEPENDENT_GATE_MET: "Independent practice met the mastery criteria.",
  NO_VERIFIED_INDEPENDENT_EVIDENCE: "Complete an independent task to measure this skill.",
  UNRESOLVED_CRITICAL_PATTERN: "A critical pattern still needs attention.",
  MASTERY_EVIDENCE_INSUFFICIENT: "More independent practice is needed to confirm mastery.",
  EVIDENCE_REVIEW_DUE: "Complete a fresh task to check this skill again.",
};

function contextLabel(key: string) {
  return key
    .split("|")
    .filter((v) => v !== "exact-choice-v1")
    .map((v) => displayLabel(v.replaceAll("-", " ")))
    .join(" · ");
}

function SkillGroups({ rows }: { rows: Skill[] }) {
  const children = new Map<string, Skill[]>();
  const ids = new Set(rows.map((row) => row.id));
  const roots: Skill[] = [];
  for (const row of rows) {
    if (!row.parentId || !ids.has(row.parentId)) roots.push(row);
    else {
      const group = children.get(row.parentId) ?? [];
      group.push(row);
      children.set(row.parentId, group);
    }
  }
  function branch(skill: Skill, depth: number) {
    const items = children.get(skill.id);
    const Icon = skill.id === "writing" ? PenLine : BookOpenText;
    const heading = (
      <div className="skill-heading">
        <div className="skill-description">
          <h3>{skill.label}</h3>
          <p>{skill.objective}</p>
        </div>
        {skill.measurements.length === 0 && <StatusBadge state={skill.state} />}
      </div>
    );
    if (!items)
      return (
        <article key={skill.id} className="skill-leaf">
          <div className="skill-line">
            {heading}
            <GrammarLink compact skill={skill.id} />
          </div>
          <Evidence skill={skill} />
        </article>
      );
    return (
      <details key={skill.id} open className="skill-group" data-skill={skill.id}>
        <summary>
          {depth === 0 && <Icon size={22} aria-hidden />}
          {heading}
          <ChevronDown className="skill-chevron" size={18} aria-hidden />
        </summary>
        <div className="skill-children">
          <GrammarLink compact skill={skill.id} />
          <Evidence skill={skill} />
          {items.map((child) => branch(child, depth + 1))}
        </div>
      </details>
    );
  }
  return <div className="skill-groups">{roots.map((root) => branch(root, 0))}</div>;
}

function Evidence({ skill }: { skill: Skill }) {
  return (
    <>
      {skill.measurements.map((m) => (
        <div key={m.comparisonKey} className="ui-panel bg-background p-md grid gap-sm">
          <div className="flex flex-wrap items-center justify-between gap-sm">
            <strong>{contextLabel(m.comparisonKey)}</strong>
            <StatusBadge state={m.state} />
          </div>
          {m.accuracy !== null && (
            <div className="flex items-center flex-wrap gap-sm">
              <div
                className="flex-1 min-w-20 h-2 rounded-full bg-[#e2def2]"
                role="meter"
                aria-label={skill.label + " accuracy · " + contextLabel(m.comparisonKey)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(m.accuracy * 100)}
              >
                <div
                  className="rounded-full h-full bg-primary"
                  style={{ width: m.accuracy * 100 + "%" }}
                />
              </div>
              <strong>{Math.round(m.accuracy * 100)}%</strong>
              <span>
                {m.correctOpportunities}/{m.totalOpportunities} correct
              </span>
            </div>
          )}
          <p>{reasons[m.reasonCode] ?? displayLabel(m.reasonCode)}</p>
          <p className="text-sm text-on-surface-variant">
            {m.evidenceCount} independent {m.evidenceCount === 1 ? "task" : "tasks"}
            {m.lastAssessedAt &&
              " · Last assessed " + new Date(m.lastAssessedAt).toLocaleDateString()}
          </p>
        </div>
      ))}
      {skill.achievements?.map((a) => (
        <p className="text-sm text-on-surface-variant" key={a.comparisonKey}>
          Past milestone · {contextLabel(a.comparisonKey)} ·{" "}
          {new Date(a.achievedAt).toLocaleDateString()}
        </p>
      ))}
    </>
  );
}
