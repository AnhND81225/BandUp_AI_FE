import { tr } from "../../i18n";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Clock3 } from "lucide-react";
import { api } from "../../services/api";
import { useAppStore } from "../../store/useAppStore";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import { displayLabel, StatusBadge } from "../../components/common/StatusBadge";
import type { Blueprint, Summary } from "./TimedExam";
const base = "/practice/exams";
export function ExamCatalog() {
  const { navigate, profile, vietnamese: vi } = useAppStore();
  const [filter, setFilter] = useState("all");

  const track = profile.examTrack;
  const [available, setAvailable] = useState<Blueprint[]>([]),
    [history, setHistory] = useState<Summary[]>([]);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(true),
    [reload, setReload] = useState(0);
  const intent = useRef({ id: "", key: "" });
  useEffect(() => {
    const c = new AbortController();
    setBusy(true);
    setError("");
    setAvailable([]);
    Promise.allSettled([
      api<Summary[]>(base, { signal: c.signal }).then((data) => {
        if (!c.signal.aborted) setHistory(data);
      }),
      api<Blueprint[]>("/content/exams?track=" + encodeURIComponent(track), {
        signal: c.signal,
      }).then((data) => {
        if (!c.signal.aborted) setAvailable(data);
      }),
    ]).then((values) => {
      if (c.signal.aborted) return;
      setBusy(false);
      for (const value of values) if (value.status === "rejected") setError(value.reason.message);
    });
    return () => c.abort();
  }, [track, reload]);
  const [pending, setPending] = useState<Blueprint>();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (pending) dialog.current?.showModal();
  }, [pending]);
  async function start(b: Blueprint) {
    if (busy || error || active || !available.includes(b)) return;
    dialog.current?.close();
    if (intent.current.id !== b.id) intent.current = { id: b.id, key: crypto.randomUUID() };
    setBusy(true);
    setError("");
    try {
      const e = await api<Summary>(base, {
        method: "POST",
        headers: { "Idempotency-Key": intent.current.key },
        body: JSON.stringify({ track, blueprintId: b.id }),
      });
      navigate("exam-center", { attempt: e.id });
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }
  const active = history.find((e) => e.state === "ACTIVE");
  const [expanded, setExpanded] = useState(false);
  const finished = history.filter((e) => e.state !== "ACTIVE");
  const visible = available.filter(
    (b) => filter === "all" || b.sections.length === (filter === "full" ? 4 : 2),
  );
  const formatDate = (date: string) =>
    new Date(date).toLocaleString(vi ? "vi-VN" : "en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  return (
    <>
      <dialog
        ref={dialog}
        aria-labelledby="exam-question"
        onClose={() => setPending(undefined)}
        className="m-auto w-[min(92vw,460px)] rounded-[28px] bg-white p-7 text-[#0b1d3a] shadow-xl backdrop:bg-[#0b1d3a]/30 backdrop:backdrop-blur-[2px] [overflow-wrap:anywhere]"
      >
        {pending && (
          <>
            <p className="text-[13px] font-medium text-[#385ace]">
              {vi ? "Xác nhận bắt đầu" : "Confirm start"}
            </p>
            <h2 id="exam-question" className="mt-2 text-[22px] font-medium tracking-[-0.02em]">
              {pending.title}
            </h2>
            <p className="my-3 flex items-center gap-2">
              {pending.sections.length} {vi ? "phần" : "sections"} ·{pending.minutes}{" "}
              {vi ? "phút" : "minutes"}
            </p>
            <ol className="mb-4 divide-y divide-[#0b1d3a]/8 rounded-2xl bg-[#f5f8fc] px-4 text-sm">
              {pending.sections.map((section, index) => (
                <li key={section.id} className="flex gap-3 py-3">
                  <span className="text-[#385ace]">0{index + 1}</span>
                  {tr(displayLabel(section.type))}
                </li>
              ))}
            </ol>
            <p className="text-sm text-[#52627c]">
              {vi
                ? "Đồng hồ vẫn chạy khi bạn rời bài thi. Khi hết giờ, chỉ câu trả lời đã lưu được tính."
                : "The timer continues if you leave. At time up, only saved answers count."}
            </p>
            {pending.sections?.length === 4 && (
              <p className="mt-2 text-sm font-medium">
                {vi ? "Bạn cần micrô cho phần Nói." : "Speaking requires a microphone."}
              </p>
            )}
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <ActionPillButton tone="secondary" onClick={() => dialog.current?.close()}>
                {vi ? "Hủy" : "Cancel"}
              </ActionPillButton>
              <ActionPillButton
                disabled={busy || !!error || !!active || !available.includes(pending)}
                onClick={() => start(pending)}
              >
                {vi ? "Bắt đầu tính giờ" : "Start timer"}
              </ActionPillButton>
            </div>
          </>
        )}
      </dialog>
      <header className="mb-2 flex flex-wrap items-center justify-between gap-4">
        <h1 aria-label={tr("Exam Center")}>{vi ? "Thi thử" : "Mock Tests"}</h1>
        {!active && (
          <div className="inline-flex flex-wrap rounded-[22px] bg-[#eef3fa] p-1">
            {[
              ["all", "All", "Tất cả"],
              ["full", "Full test", "Đủ 4 kỹ năng"],
              ["pair", "Listening + Reading", "Nghe + Đọc"],
            ].map(([key, en, vn]) => (
              <button
                key={key}
                type="button"
                aria-pressed={key === filter}
                onClick={() => setFilter(key)}
                className={`cursor-pointer rounded-full px-2.5 sm:px-4 py-2 text-[13px] font-medium ${filter === key ? "bg-[#0b1d3a] text-white" : "text-[#1d2f4f]"}`}
              >
                {vi ? vn : en}
              </button>
            ))}
          </div>
        )}
      </header>
      <section
        className="grid min-w-0 gap-5 [overflow-wrap:anywhere]"
        aria-label={tr("Timed practice")}
      >
        {error && (
          <p role="alert">
            {error}{" "}
            <button className="ui-button" onClick={() => setReload((n) => n + 1)}>
              {tr("Reload exams")}
            </button>
          </p>
        )}
        {busy && (
          <p role="status" className="brand-loading">
            {tr("Loading exams…")}
          </p>
        )}
        {active ? (
          <article className="flex flex-wrap items-center justify-between gap-5 rounded-[26px] bg-gradient-to-br from-white to-[#edf4ff] p-7 ring-1 ring-[#0b1d3a]/6">
            <div>
              <StatusBadge state={active.state} label={vi ? "Đang làm" : "In progress"} />
              <h2 className="mt-3 text-[22px] font-medium">{active.title}</h2>
              <p className="mt-2 text-sm text-[#52627c]">
                {vi ? "Hạn nộp" : "Deadline"} ·{" "}
                <time dateTime={active.expiresAt}>{formatDate(active.expiresAt)}</time>
              </p>
            </div>
            <ActionPillButton onClick={() => navigate("exam-center", { attempt: active.id })}>
              {tr("Resume exam")}
            </ActionPillButton>
          </article>
        ) : (
          <div className="grid min-w-0 gap-5 md:grid-cols-2">
            {visible.map((b) => (
              <article
                key={b.id}
                className="flex min-w-0 flex-col justify-between rounded-[26px] bg-white p-6 ring-1 ring-[#0b1d3a]/6 sm:p-7"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#52627c]">
                    <span>IELTS {b.track || track}</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock3 aria-hidden size={15} />
                      {b.minutes} {vi ? "phút" : "min"}
                    </span>
                  </div>
                  <h2 className="mt-3 text-[21px] font-medium tracking-[-0.02em]">{b.title}</h2>
                </div>
                <div className="mt-6 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-[#0b1d3a]/8 pt-4">
                  <span className="text-[13px] text-[#52627c]">
                    {b.sections.length} {vi ? "phần" : "sections"} ·{" "}
                    {b.sections.length === 4
                      ? vi
                        ? "Đủ 4 kỹ năng"
                        : "Full test"
                      : vi
                        ? "Nghe + Đọc"
                        : "Listening + Reading"}
                  </span>
                  <button
                    type="button"
                    className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 text-[14px] font-medium hover:text-[#385ace] disabled:opacity-50"
                    disabled={busy || !!error}
                    onClick={() => setPending(b)}
                  >
                    {tr("Start exam")} <ArrowUpRight size={16} aria-hidden />
                  </button>
                </div>
              </article>
            ))}
            {!busy && !error && !visible.length && (
              <p role="status" className="rounded-[26px] bg-white p-7 text-[#52627c] md:col-span-2">
                {available.length
                  ? vi
                    ? "Không có bài thi phù hợp."
                    : "No matching exams."
                  : [tr("No reviewed exams for"), track, tr("yet.")].join(" ")}
              </p>
            )}
          </div>
        )}
        {!!finished.length && (
          <section className="rounded-[26px] bg-white px-6 py-5 ring-1 ring-[#0b1d3a]/6">
            <h2 className="mb-3 text-lg font-medium">
              {vi ? "Lịch sử thi thử" : "Mock test history"}
            </h2>
            {finished.slice(0, expanded ? finished.length : 3).map((e) => (
              <article
                className="flex flex-wrap items-center justify-between gap-3 border-t border-[#0b1d3a]/8 py-4"
                key={e.id}
              >
                <div>
                  <h3 className="font-medium">{e.title}</h3>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-[13px] text-[#52627c]">
                    <StatusBadge
                      state={e.state}
                      label={e.state === "EXPIRED" ? (vi ? "Hết giờ" : "Time up") : tr("Submitted")}
                    />
                    <time dateTime={e.startedAt}>{formatDate(e.startedAt)}</time>
                  </div>
                </div>
                <ActionPillButton
                  tone="secondary"
                  onClick={() => navigate("exam-center", { attempt: e.id })}
                >
                  {tr("Exam results")}
                </ActionPillButton>
              </article>
            ))}
            {finished.length > 3 && (
              <button
                className="ui-button"
                aria-expanded={expanded}
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? (vi ? "Thu gọn" : "Show less") : vi ? "Xem tất cả" : "Show all"} (
                {finished.length})
              </button>
            )}
          </section>
        )}
      </section>
    </>
  );
}
