import { tr } from "../../i18n";
import "../learning/hubs.css";
import { skillLabel } from "../mistakes/labels";
import { ChevronRight, BookOpen, Layers3, Clock3, PenLine } from "lucide-react";
import { DueReview } from "../reading/DueReview";
import { Grammar } from "./Grammar";
import { useAppStore } from "../../store/useAppStore";
import { Vocabulary } from "../reading/Vocabulary";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import { useEffect, useState } from "react";
import { AppShell } from "../../components/layout/AppShell";
import {
  knowledgePage,
  knowledgeDetail,
  type KnowledgeCard,
  type KnowledgeDetail,
} from "../../services/knowledge";

export function KnowledgeHubView() {
  const { profile, locationKey, vietnamese: vi } = useAppStore();
  const params = new URLSearchParams(locationKey.split("?")[1]);
  const focus = params.get("grammar") ?? "";
  const tabs = [
    ["library", vi ? "Thư viện" : "Library", BookOpen],
    ["words", vi ? "Từ vựng" : "My vocabulary", Layers3],
    ["due", vi ? "Ôn tập" : "Due for review", Clock3],
    ["grammar", vi ? "Ngữ pháp" : "Grammar practice", PenLine],
  ] as const;
  const tab = focus
    ? "grammar"
    : (tabs.find(([id]) => id === params.get("study"))?.[0] ?? "library");
  const [track, setTrack] = useState(profile.examTrack as string),
    [skill, setSkill] = useState(""),
    [search, setSearch] = useState("");
  const [query, setQuery] = useState(""),
    [cursor, setCursor] = useState<string | undefined>(),
    [retry, setRetry] = useState(0);
  const [cards, setCards] = useState<KnowledgeCard[]>([]),
    [next, setNext] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null),
    [detail, setDetail] = useState<KnowledgeDetail | null>(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [detailBusy, setDetailBusy] = useState(false),
    [detailError, setDetailError] = useState("");
  useEffect(() => {
    if (tab !== "library") return;
    const controller = new AbortController();
    setBusy(true);
    setError("");
    setSelected(null);
    setDetail(null);
    knowledgePage({ track, skill, query, cursor }, controller.signal)
      .then((page) => {
        if (!controller.signal.aborted) {
          setCards(page.items);
          setNext(page.nextCursor);
        }
      })
      .catch((reason) => {
        if (!controller.signal.aborted) {
          setCards([]);
          setNext(null);
          setError(reason.message || "Knowledge is unavailable.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [track, skill, query, cursor, retry, tab]);
  useEffect(() => {
    if (!selected || tab !== "library") return;
    const controller = new AbortController();
    setDetail(null);
    setDetailError("");
    setDetailBusy(true);
    knowledgeDetail(selected, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setDetail(value);
      })
      .catch((reason) => {
        if (!controller.signal.aborted)
          setDetailError(reason.message || "This reference is no longer available.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setDetailBusy(false);
      });
    return () => controller.abort();
  }, [selected, tab]);
  return (
    <AppShell
      coachContext="Knowledge Hub"
      coachInsightTitle={vi ? "Ôn tập" : "Review"}
      coachInsightBody={
        vi ? "Thử nhớ nghĩa trước khi lật thẻ." : "Recall a word before revealing its meaning."
      }
      coachQuickActions={[]}
    >
      <section className="study-hub hub-page">
        <header className="flex flex-wrap items-center justify-between gap-5">
          <h1 aria-label={vi ? "Từ vựng & ngữ pháp" : "Knowledge Hub"}>
            {vi ? "Ôn tập" : "Review"}
          </h1>
          <nav className="study-nav" aria-label={tr("Study areas")}>
            {tabs.map(([id, title, Icon]) => (
              <a
                key={id}
                href={"#knowledge-hub?study=" + id}
                aria-current={tab === id ? "page" : undefined}
              >
                <Icon size={17} aria-hidden />
                {title}
              </a>
            ))}
          </nav>
        </header>
        {tab === "words" ? (
          <Vocabulary />
        ) : tab === "due" ? (
          <DueReview />
        ) : tab === "grammar" ? (
          <Grammar key={focus + profile.examTrack} track={profile.examTrack} focus={focus} />
        ) : (
          <>
            {!selected && (
              <>
                <form
                  className="knowledge-filters flex flex-wrap gap-md"
                  onSubmit={(event) => {
                    event.preventDefault();
                    setCursor(undefined);
                    setQuery(search);
                    setRetry((n) => n + 1);
                  }}
                >
                  <label>
                    {vi ? "Hệ thi" : tr("Track")}
                    <select
                      className="ui-control block border border-border rounded p-sm"
                      value={track}
                      onChange={(event) => {
                        setTrack(event.target.value);
                        setCursor(undefined);
                      }}
                    >
                      <option>Academic</option>
                      <option>General Training</option>
                    </select>
                  </label>
                  <label>
                    {vi ? "Kỹ năng" : tr("Skill")}
                    <select
                      className="ui-control block border border-border rounded p-sm"
                      value={skill}
                      onChange={(event) => {
                        setSkill(event.target.value);
                        setCursor(undefined);
                      }}
                    >
                      <option value="">{vi ? "Tất cả" : tr("All skills")}</option>
                      <option value="grammar.agreement">{tr("Subject–verb agreement")}</option>
                      <option value="grammar.articles">{tr("Articles")}</option>
                      <option value="grammar.tense">{tr("Tense")}</option>
                      <option value="writing.task1">Writing Task 1</option>
                      <option value="writing.task2">Writing Task 2</option>
                      <option value="writing.cohesion">{tr("Cohesion")}</option>
                      <option value="writing.overview">{tr("Overview")}</option>
                    </select>
                  </label>
                  <label className="hub-query">
                    {vi ? "Từ khóa" : "Keyword"}
                    <input
                      className="ui-control block w-full border border-border rounded p-sm"
                      maxLength={200}
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    />
                  </label>
                  <ActionPillButton type="submit" className="self-end" disabled={busy}>
                    {vi ? "Tìm" : "Search"}
                  </ActionPillButton>
                </form>
                {busy ? (
                  <p role="status" className="brand-loading">
                    {vi ? "Đang tải…" : tr("Loading…")}
                  </p>
                ) : error ? (
                  <p role="alert">
                    {error}{" "}
                    <button className="ui-button" onClick={() => setRetry((n) => n + 1)}>
                      {tr("Retry")}
                    </button>
                  </p>
                ) : cards.length === 0 ? (
                  <p role="status">
                    {vi ? "Không có tài liệu phù hợp." : "No matching lessons."}{" "}
                    <a className="ui-button" href="#knowledge-hub?study=words">
                      {vi ? "Thêm từ vựng" : "Save a word"}
                    </a>
                  </p>
                ) : (
                  <div className="hub-list">
                    {cards.map((card) => (
                      <button
                        className="hub-reference"
                        key={card.id}
                        aria-label={card.title}
                        onClick={() => setSelected(card.id)}
                      >
                        <span>
                          {card.title}
                          <small>
                            {skillLabel(card.skillId)} · {card.track}
                          </small>
                        </span>
                        <ChevronRight aria-hidden />
                      </button>
                    ))}
                  </div>
                )}
                {next && !busy ? (
                  <button className="ui-button self-start" onClick={() => setCursor(next)}>
                    {tr("Next page")}
                  </button>
                ) : null}
                {cursor ? (
                  <button className="ui-button self-start" onClick={() => setCursor(undefined)}>
                    {tr("First page")}
                  </button>
                ) : null}
              </>
            )}
            {selected ? (
              <section
                aria-label={tr("Knowledge reference")}
                className="border-t border-border pt-lg flex flex-col gap-md"
              >
                <button
                  autoFocus
                  className="ui-button self-start"
                  onClick={() => {
                    setSelected(null);
                    setDetail(null);
                  }}
                >
                  {vi ? "Quay lại" : "Close reference"}
                </button>
                {detailBusy ? (
                  <p role="status" className="brand-loading">
                    {tr("Loading reference…")}
                  </p>
                ) : detailError ? (
                  <p role="alert">{detailError}</p>
                ) : detail ? (
                  <>
                    <h2 className="font-headline text-headline-sm">{detail.title}</h2>
                    <p>{detail.objective}</p>
                    {detail.chunks.map((chunk) => (
                      <article key={chunk.id}>
                        <h3 className="font-title text-title-md">{chunk.section}</h3>
                        <p className="whitespace-pre-wrap break-words">{chunk.text}</p>
                      </article>
                    ))}
                    <p className="text-body-sm">
                      {detail.attribution}
                      {detail.sourceUrl?.startsWith("https://") ? (
                        <>
                          {" "}
                          ·{" "}
                          <a
                            href={detail.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="ui-button"
                          >
                            {tr("Source")}
                          </a>
                        </>
                      ) : null}
                    </p>
                  </>
                ) : null}
              </section>
            ) : null}
          </>
        )}
      </section>
    </AppShell>
  );
}
