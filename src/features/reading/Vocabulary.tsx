import { AddWord } from "../knowledge/LanguageTools";
import { WordCard } from "./WordCard";
import { StudyStudio } from "../knowledge/StudyStudio";
import { useEffect, useState } from "react";
import { api } from "../../services/api";
import { ActionPillButton } from "../../components/common/ActionPillButton";

import "./reading.css";

export interface Word {
  lemma: string;
  sense: string;
  context: string;
  topic?: string | null;
  ipa?: string | null;
  collocation?: string | null;
  origin?: string;
  repetitions?: number;
  revision?: number;
}
interface Page {
  items: (Word & { id: string })[];
  nextCursor: string | null;
}

export function Vocabulary() {
  const [version, setVersion] = useState(0);
  return (
    <>
      <AddWord saved={() => setVersion((x) => x + 1)} />
      <Deck key={version} />
    </>
  );
}
function Deck() {
  const [page, setPage] = useState<Page | null>(null);
  const [error, setError] = useState("");
  const [cursor, setCursor] = useState("");
  const [retry, setRetry] = useState(0);
  const [index, setIndex] = useState(0);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const c = new AbortController();
    setPage(null);
    setIndex(0);
    setShow(false);
    setError("");
    api<Page>("/profile/vocabulary" + (cursor ? "?cursor=" + encodeURIComponent(cursor) : ""), {
      signal: c.signal,
    })
      .then((value) => {
        if (!c.signal.aborted) setPage(value);
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      });
    return () => c.abort();
  }, [cursor, retry]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const all = page?.items ?? [];
  const topics = [...new Set(all.map((w) => w.topic).filter(Boolean))];
  const again = all.filter((w) => w.repetitions === 0 && !!w.revision);
  const cards =
    filter === "again" ? again : filter ? all.filter((w) => "topic-" + w.topic === filter) : all;
  const card = cards[index];
  const nextCursor = filter ? null : page?.nextCursor;
  function chooseFilter(value: string) {
    setFilter(value);
    setShow(false);
    setIndex(0);
    setQuery("");
  }
  if (error)
    return (
      <div role="alert">
        {error}{" "}
        <button className="ui-button" onClick={() => setRetry((n) => n + 1)}>
          Retry vocabulary
        </button>
      </div>
    );
  if (!page) return <p role="status">Loading cards…</p>;
  if (!card)
    return (
      <div>
        <p>
          {page.items.length || cursor
            ? "Practice complete."
            : "Add your own card above or save a word from a Reading review."}
        </p>
        <ActionPillButton href="#reading-studio">Open Reading</ActionPillButton>
        {(!!page.items.length || cursor) && (
          <button
            className="ui-button"
            onClick={() => {
              setCursor("");
              chooseFilter("");
            }}
          >
            Practice again
          </button>
        )}
      </div>
    );
  return (
    <StudyStudio
      items={cards.map((item) => item.lemma)}
      index={index}
      choose={(i) => {
        setIndex(i);
        setShow(false);
      }}
    >
      {(topics.length > 0 || again.length > 0) && (
        <label>
          Practise on this page
          <select
            className="ui-control"
            value={filter}
            onChange={(e) => chooseFilter(e.target.value)}
          >
            <option value="">All words ({all.length})</option>
            {again.length > 0 && <option value="again">Rated Again ({again.length})</option>}
            {topics.map((t) => (
              <option key={t} value={"topic-" + t}>
                {t}
              </option>
            ))}
          </select>
        </label>
      )}
      <details>
        <summary className="cursor-pointer font-semibold">Look up a saved word</summary>
        <label>
          Search this page by word, topic, meaning or context
          <input
            type="search"
            className="ui-control w-full"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        {query.trim() && (
          <ul>
            {cards
              .filter((w) =>
                [w.lemma, w.sense, w.context, w.topic ?? "", w.collocation ?? ""].some((v) =>
                  v.toLowerCase().includes(query.trim().toLowerCase()),
                ),
              )
              .map((w) => (
                <li key={w.id} className="my-md">
                  <button
                    className="ui-button"
                    onClick={() => {
                      setIndex(cards.indexOf(w));
                      setShow(false);
                      setQuery("");
                    }}
                  >
                    {w.lemma}
                  </button>{" "}
                  · {w.sense}
                  <p>{w.context}</p>
                </li>
              ))}
          </ul>
        )}
      </details>
      <WordCard card={card} index={index} count={cards.length} shown={show} />
      <div className="study-actions">
        {index > 0 && (
          <ActionPillButton
            tone="secondary"
            onClick={() => {
              setShow(false);
              setIndex(index - 1);
            }}
          >
            Previous word
          </ActionPillButton>
        )}
        {show ? (
          <>
            <ActionPillButton tone="secondary" onClick={() => setShow(false)}>
              Hide meaning
            </ActionPillButton>
            <ActionPillButton
              onClick={() => {
                setShow(false);
                if (index + 1 === cards.length && nextCursor) setCursor(nextCursor);
                else setIndex(index + 1);
              }}
            >
              {index + 1 === cards.length && !nextCursor ? "Finish practice" : "Next word"}
            </ActionPillButton>
          </>
        ) : (
          <ActionPillButton onClick={() => setShow(true)}>Reveal meaning</ActionPillButton>
        )}
      </div>
    </StudyStudio>
  );
}
export function SaveWord({
  word,
  index,
  evaluationId,
}: {
  word: Word;
  index: number;
  evaluationId: string;
}) {
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [saved, setSaved] = useState(false);
  async function save() {
    setBusy(true);
    setMessage("");
    try {
      const result = await api<{ created: boolean; id: string }>("/profile/vocabulary", {
        method: "POST",
        body: JSON.stringify({ evaluationId, index }),
      });
      if (!result.id || typeof result.created !== "boolean")
        throw new Error("Check your vocabulary before retrying.");
      setSaved(true);
      setMessage(result.created ? "Saved to My vocabulary" : "Already in My vocabulary");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="reading-stack">
      <h3>{word.lemma}</h3>
      <p>{word.sense}</p>
      <blockquote>{word.context}</blockquote>
      {saved ? (
        <ActionPillButton tone="secondary" href="#knowledge-hub?study=words">
          Open Knowledge Hub
        </ActionPillButton>
      ) : (
        <button className="ui-button" disabled={busy} onClick={save}>
          Save {word.lemma}
        </button>
      )}
      {message && <p role="status">{message}</p>}
    </article>
  );
}
