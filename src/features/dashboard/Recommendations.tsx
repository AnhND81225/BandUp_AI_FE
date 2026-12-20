import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";
import { recentAttempts, type AttemptSummary } from "../../services/practice";
import type { Dashboard, Plan } from "../../services/adaptive";
import { routeHash } from "../../services/routes";
import { studioSuggestion } from "./StudyFocus";
import { SKILL_META, t, type SkillId } from "../../data/studyCopy";

const destinations = {
  WRITING_TASK_1: ["writing", "writing-task1"],
  WRITING_TASK_2: ["writing", "writing-studio"],
  READING: ["reading", "reading-studio"],
  LISTENING: ["listening", "listening-studio"],
} as const;
type Row = {
  skill: SkillId;
  title: string;
  label: string;
  note: string;
  action: string;
  href: string;
};

function recommendations(
  rows: AttemptSummary[],
  data: Dashboard,
  plan: Plan,
  track: string,
  vi: boolean,
) {
  const result: Row[] = [];
  const used = new Set<string>();
  if (data.nextAction?.kind === "STUDIO") used.add(data.nextAction.skillId);
  for (const item of rows) {
    if (
      item.state !== "DRAFT" ||
      item.track !== track ||
      !item.title ||
      !Object.hasOwn(destinations, item.contentType) ||
      item.contentType === "DIAGNOSTIC" ||
      item.contentType === "TRANSFER"
    )
      continue;
    const [skill, route] = destinations[item.contentType];
    if (
      used.has(skill) ||
      plan.tasks.some(
        (task) => task.attemptId === item.id || task.content.versionId === item.contentVersionId,
      )
    )
      continue;
    const href = routeHash(route, { attempt: item.id });
    if (!href.includes("?attempt=")) continue;
    const date = new Date(item.startedAt);
    const writing = skill === "writing";
    used.add(skill);
    result.push({
      skill,
      title: item.title,
      label: writing ? (vi ? "Bản nháp" : "Draft") : vi ? "Đang làm" : "In progress",
      note: Number.isFinite(date.getTime())
        ? (vi ? "Bắt đầu ngày " : "Started ") +
          date.toLocaleDateString(vi ? "vi-VN" : "en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })
        : "",
      action: vi ? "Tiếp tục" : writing ? "Continue" : "Resume",
      href,
    });
    if (result.length === 3) break;
  }
  const focus = studioSuggestion(data);
  if (focus && result.length < 3) {
    const skill = focus.name.toLowerCase() as SkillId;
    if (!used.has(skill))
      result.splice(1, 0, {
        skill,
        title: vi ? "Luyện " + t(SKILL_META[skill].name, "vi") : focus.name + " practice",
        label: vi ? "Nên luyện thêm" : "Focus area",
        note: focus.reason,
        action: vi ? "Luyện ngay" : "Practise",
        href: skill === "writing" ? routeHash("learning-hub", { skill }) : "#" + skill + "-studio",
      });
  }
  return result;
}

export function Recommendations({
  data,
  plan,
  track,
  vi,
  refresh,
}: {
  data: Dashboard;
  plan: Plan;
  track: string;
  vi: boolean;
  refresh: number;
}) {
  const [history, setHistory] = useState<AttemptSummary[] | null>();
  useEffect(() => {
    const controller = new AbortController();
    setHistory(undefined);
    recentAttempts(controller.signal)
      .then((rows) => {
        if (!controller.signal.aborted) setHistory(Array.isArray(rows) ? rows : null);
      })
      .catch(() => {
        if (!controller.signal.aborted) setHistory(null);
      });
    return () => controller.abort();
  }, [refresh]);
  const rows = recommendations(history ?? [], data, plan, track, vi);
  return (
    <section className="today-recommendations" aria-labelledby="recommended-title">
      <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
        <h2 id="recommended-title" className="today-title">
          {vi ? "Đề xuất cho bạn" : "Recommended for you"}
        </h2>
        <a
          href="#learning-hub"
          className="inline-flex items-center gap-1 text-sm text-[#395fce] font-medium py-2"
        >
          {vi ? "Khám phá kho bài tập" : "Explore all practice"}
          <ArrowUpRight size={17} aria-hidden />
        </a>
      </div>
      {rows.length > 0 && (
        <ul>
          {rows.map((row) => (
            <li key={row.skill}>
              <img src={`/study/skill_${row.skill}_cutout.png`} alt="" />
              <div>
                <small>
                  {t(SKILL_META[row.skill].name, vi ? "vi" : "en")} · {row.label}
                </small>
                <h3>{row.title}</h3>
                <p>{row.note}</p>
              </div>
              <a href={row.href} aria-label={row.action + " · " + row.title}>
                {row.action} <ArrowRight size={17} aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      )}
      {history === null ? (
        <p role="status">
          {vi ? "Chưa tải được bài đang làm." : "Could not load unfinished practice."}
        </p>
      ) : (
        !rows.length && (
          <p role="status">
            {!history
              ? vi
                ? "Đang tải…"
                : "Loading…"
              : vi
                ? "Chọn một bài luyện tập để bắt đầu."
                : "Choose a practice task to get started."}
          </p>
        )
      )}
    </section>
  );
}
