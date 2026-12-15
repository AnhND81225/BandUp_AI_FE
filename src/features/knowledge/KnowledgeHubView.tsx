import { BookOpen, Layers3, Clock3, PenLine } from "lucide-react";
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
  const { profile, locationKey } = useAppStore();
  const params = new URLSearchParams(locationKey.split("?")[1]);
  const focus = params.get("grammar") ?? "";
  const tabs = [
    ["library", "Library", BookOpen],
    ["words", "My vocabulary", Layers3],
    ["due", "Due for review", Clock3],
    ["grammar", "Grammar practice", PenLine],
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
      coachInsightTitle="Reviewed references"
      coachInsightBody="Use a reviewed rule, explain it in your own words, then try an independent task."
      coachPlaceholder="Open an owned guided attempt to ask for a source-backed hint."
      coachInputLabel="Learning support"
      coachQuickActions={[]}
    >
      <section className="study-hub flex flex-col gap-lg">
        <h1 className="font-headline text-headline-lg">Knowledge Hub</h1>
        <nav className="study-nav" aria-label="Study areas">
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
        {tab === "words" ? (
          <Vocabulary />
        ) : tab === "due" ? (
          <DueReview />
        ) : tab === "grammar" ? (
          <Grammar key={focus + profile.examTrack} track={profile.examTrack} focus={focus} />
        ) : (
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
                Track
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
                Skill
                <select
                  className="ui-control block border border-border rounded p-sm"
                  value={skill}
                  onChange={(event) => {
                    setSkill(event.target.value);
                    setCursor(undefined);
                  }}
                >
                  <option value="">All skills</option>
                  <option value="grammar.agreement">Subject–verb agreement</option>
                  <option value="grammar.articles">Articles</option>
                  <option value="grammar.tense">Tense</option>
                  <option value="writing.task1">Writing Task 1</option>
                  <option value="writing.task2">Writing Task 2</option>
                  <option value="writing.cohesion">Cohesion</option>
                  <option value="writing.overview">Overview</option>
                </select>
              </label>
              <label className="grow">
                Find a concept
                <input
                  className="ui-control block w-full border border-border rounded p-sm"
                  maxLength={200}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
              <ActionPillButton type="submit" className="self-end" disabled={busy}>
                Search
              </ActionPillButton>
            </form>
            {busy ? (
              <p role="status" className="brand-loading">
                Loading reviewed knowledge…
              </p>
            ) : error ? (
              <p role="alert">
                {error}{" "}
                <button className="ui-button" onClick={() => setRetry((n) => n + 1)}>
                  Retry
                </button>
              </p>
            ) : cards.length === 0 ? (
              <p role="status">
                No reviewed knowledge matches these filters. Try another skill or search.
              </p>
            ) : (
              <div className="brand-grid grid md:grid-cols-2 gap-lg">
                {cards.map((card) => (
                  <article
                    key={card.id}
                    className="ui-surface p-lg bg-surface flex flex-col gap-sm"
                  >
                    <p className="text-label-sm text-on-surface-secondary">
                      {card.skillId} · {card.track}
                    </p>
                    <h2 className="font-title text-title-lg">
                      <button className="ui-button text-left" onClick={() => setSelected(card.id)}>
                        {card.title}
                      </button>
                    </h2>
                    <p>{card.objective}</p>
                    <p className="text-body-sm text-on-surface-secondary">{card.attribution}</p>
                  </article>
                ))}
              </div>
            )}
            {next && !busy ? (
              <button className="ui-button self-start" onClick={() => setCursor(next)}>
                Next page
              </button>
            ) : null}
            {cursor ? (
              <button className="ui-button self-start" onClick={() => setCursor(undefined)}>
                First page
              </button>
            ) : null}
            {selected ? (
              <section
                aria-label="Knowledge reference"
                className="border-t border-border pt-lg flex flex-col gap-md"
              >
                <button
                  className="ui-button self-start"
                  onClick={() => {
                    setSelected(null);
                    setDetail(null);
                  }}
                >
                  Close reference
                </button>
                {detailBusy ? (
                  <p role="status" className="brand-loading">
                    Loading reference…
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
                            Source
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
