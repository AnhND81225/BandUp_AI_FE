import { useEffect, useMemo, useState } from "react";
import { Clock3, FileText } from "lucide-react";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import { StatusBadge, displayLabel } from "../../components/common/StatusBadge";
import { useAppStore } from "../../store/useAppStore";
import {
  libraryHistory,
  libraryPage,
  latestAttempts,
  attemptLink,
  type LibraryItem,
} from "../../services/library";
import type { AttemptSummary } from "../../services/practice";
import { LibrarySearch } from "./LibrarySearch";
import { RecentWriting } from "./RecentWriting";
import { AttemptResult } from "./AttemptResult";

export function PracticeLibrary<T extends LibraryItem>({
  type,
  track,
  parse,
  start,
  locked = false,
  empty,
}: {
  type: string;
  track: string;
  parse: (v: unknown) => T;
  start: (item: T) => void;
  locked?: boolean;
  empty?: React.ReactNode;
}) {
  const { vietnamese: vi } = useAppStore();
  const writing = type === "" || type.startsWith("WRITING");
  const [input, setInput] = useState("");
  const [q, setQuery] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [state, setState] = useState("");
  const [pages, setPages] = useState([""]);
  const [refresh, setRefresh] = useState(0);
  const [history, setHistory] = useState<AttemptSummary[] | null>();
  const [page, setPage] = useState<{ items: T[]; next: string; levels: string[] }>();
  const [error, setError] = useState("");
  const latest = useMemo(() => latestAttempts(history ?? []), [history]);
  const cursor = pages[pages.length - 1];
  useEffect(() => {
    if (input.trim() === q) return;
    const timer = setTimeout(() => {
      setQuery(input.trim());
      setPages([""]);
    }, 250);
    return () => clearTimeout(timer);
  }, [input, q]);
  useEffect(() => {
    const c = new AbortController();
    libraryHistory(writing, c.signal)
      .then((rows) => {
        if (!c.signal.aborted)
          setHistory(
            rows.filter(
              (a) =>
                a.track === track &&
                (writing ? a.contentType.startsWith("WRITING_") : a.contentType === type),
            ),
          );
      })
      .catch(() => {
        if (!c.signal.aborted) {
          setHistory(null);
          setState("");
        }
      });
    return () => c.abort();
  }, [track, type, writing, refresh]);
  useEffect(() => {
    if (history === undefined) return;
    const c = new AbortController();
    setPage(undefined);
    setError("");
    libraryPage({ type, track, q, difficulty, state }, cursor, latest, parse, c.signal)
      .then((value) => {
        if (!c.signal.aborted) setPage(value);
      })
      .catch((err) => {
        if (!c.signal.aborted) setError(err.message);
      });
    return () => c.abort();
  }, [cursor, type, track, q, difficulty, state, latest, history, parse]);
  function reload() {
    setHistory(undefined);
    setPages([""]);
    setPage(undefined);
    setRefresh((n) => n + 1);
  }
  const status: Record<string, string> = {
    NEW: vi ? "Chưa làm" : "Not started",
    DRAFT: vi ? "Đang làm" : "In progress",
    SUBMITTED: vi ? "Đã nộp" : "Submitted",
  };
  const filtered = q || state || difficulty;
  const busy = locked || q !== input.trim();
  return (
    <>
      <section className="practice-library" aria-label={vi ? "Kho đề" : "Practice library"}>
        <div className="library-controls">
          <LibrarySearch value={input} onChange={setInput} disabled={locked} />
          <select
            aria-label={vi ? "Độ khó" : "Difficulty"}
            value={difficulty}
            disabled={locked || !page}
            onChange={(e) => {
              setDifficulty(e.target.value);
              setPages([""]);
            }}
          >
            <option value="">{vi ? "Mọi độ khó" : "All levels"}</option>
            {(page?.levels ?? (difficulty ? [difficulty] : [])).map((level) => (
              <option key={level} value={level}>
                {displayLabel(level)}
              </option>
            ))}
          </select>
          <select
            aria-label={vi ? "Trạng thái" : "Progress"}
            value={state}
            disabled={!history || locked}
            onChange={(e) => {
              setState(e.target.value);
              setPages([""]);
            }}
          >
            <option value="">{vi ? "Mọi trạng thái" : "All progress"}</option>
            {Object.entries(status).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </div>
        {(error || history === null) && (
          <div role="alert">
            {error || (vi ? "Chưa tải được lịch sử." : "History unavailable.")}{" "}
            <button className="ui-button" disabled={locked} onClick={reload}>
              {vi ? "Tải lại" : "Retry"}
            </button>
          </div>
        )}
        {!page && !error && <p role="status">{vi ? "Đang tải…" : "Loading practice…"}</p>}
        {page &&
          !page.items.length &&
          (filtered || cursor ? (
            <div role="status">
              {vi ? "Không có đề phù hợp." : "No matching tasks."}{" "}
              <button
                className="ui-button"
                onClick={() => {
                  setInput("");
                  setQuery("");
                  setDifficulty("");
                  setState("");
                  setPages([""]);
                }}
              >
                {vi ? "Xóa bộ lọc" : "Clear filters"}
              </button>
            </div>
          ) : (
            empty
          ))}
        {page?.items.map((item) => {
          const prior = latest.get(item.versionId);
          const draft = prior?.state === "DRAFT";
          const startText = writing
            ? vi
              ? "Làm bài"
              : "Start"
            : type === "READING"
              ? vi
                ? "Làm bài đọc"
                : "Start passage"
              : vi
                ? "Làm bài nghe"
                : "Start listening";
          const label = prior
            ? draft
              ? vi
                ? "Tiếp tục"
                : "Resume"
              : vi
                ? "Xem lại"
                : "Review"
            : startText;
          return (
            <article
              key={item.versionId}
              className="hub-task practice-card library-row"
              data-task={item.type}
            >
              <div className="library-copy">
                <div className="library-meta">
                  <span>{displayLabel(item.type)}</span>
                  {item.difficulty && <span>{displayLabel(item.difficulty)}</span>}
                  {history && (
                    <StatusBadge
                      state={prior?.state ?? "NEW"}
                      label={status[prior?.state ?? "NEW"]}
                    />
                  )}
                </div>
                <h3>{item.title}</h3>
                <div className="library-meta">
                  <span>
                    <Clock3 size={15} />
                    {item.minutes} {vi ? "phút" : "min"}
                  </span>
                  <span>
                    <FileText size={15} />
                    {writing
                      ? item.minWords + "+ " + (vi ? "từ" : "words")
                      : item.questions?.length + " " + (vi ? "câu hỏi" : "questions")}
                  </span>
                </div>
                {writing && (
                  <details>
                    <summary>{vi ? "Chi tiết" : "Details"}</summary>
                    <p>{item.objective}</p>
                    <small>
                      {item.approvalPolicy === "OWNER_APPROVAL" && "Owner-confirmed practice · "}
                      {item.source?.label} · {vi ? "Phiên bản" : "Revision"} {item.revision}
                    </small>
                  </details>
                )}
                {prior && <AttemptResult key={prior.id} attempt={prior} vi={vi} />}
              </div>
              <div className="library-actions">
                {prior && <ActionPillButton href={attemptLink(prior)}>{label}</ActionPillButton>}
                {!draft && (
                  <ActionPillButton
                    tone={prior ? "secondary" : "dark"}
                    disabled={busy}
                    aria-label={
                      prior
                        ? (vi ? "Làm lại " : "Try again ") + item.title
                        : writing
                          ? startText + " " + item.title
                          : startText
                    }
                    onClick={() => start(item)}
                  >
                    {prior ? (vi ? "Làm lại" : "Try again") : startText}
                  </ActionPillButton>
                )}
              </div>
            </article>
          );
        })}
        {page && (cursor || page.next) && (
          <div className="library-pages">
            <button
              className="ui-button"
              disabled={!cursor || busy}
              onClick={() => setPages((p) => p.slice(0, -1))}
            >
              {vi ? "Trang trước" : "Previous"}
            </button>
            <span>
              {vi ? "Trang" : "Page"} {pages.length}
            </span>
            <button
              className="ui-button"
              disabled={!page.next || busy}
              onClick={() => setPages((p) => [...p, page.next])}
            >
              {vi ? "Trang sau" : "Next"}
            </button>
          </div>
        )}
      </section>
      {!filtered &&
        (writing ? (
          <RecentWriting
            rows={(history ?? []).filter((a) => !type || a.contentType === type).slice(0, 10)}
            refresh={reload}
          />
        ) : (
          !!history?.length && (
            <details>
              <summary>{vi ? "Bài làm gần đây" : "Recent attempts"}</summary>
              {history.slice(0, 50).map((a) => (
                <a className="ui-button" key={a.id} href={attemptLink(a)}>
                  {a.title} · {status[a.state]} · {new Date(a.startedAt).toLocaleDateString()}
                </a>
              ))}
            </details>
          )
        ))}
    </>
  );
}
