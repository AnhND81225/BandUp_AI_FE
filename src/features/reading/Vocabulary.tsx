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
}
interface Page {
  items: (Word & { id: string })[];
  nextCursor: string | null;
}

export function Vocabulary() {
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
  const card = page?.items[index];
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
            : "Save a word from a Reading review to start your deck."}
        </p>
        <ActionPillButton href="#reading-studio">Open Reading</ActionPillButton>
        {(!!page.items.length || cursor) && (
          <button
            className="ui-button"
            onClick={() => {
              setCursor("");
              setIndex(0);
            }}
          >
            Practice again
          </button>
        )}
      </div>
    );
  return (
    <StudyStudio
      items={page.items.map((item) => item.lemma)}
      index={index}
      choose={(i) => {
        setIndex(i);
        setShow(false);
      }}
    >
      <details>
        <summary className="cursor-pointer font-semibold">Look up a saved word</summary>
        <label>
          Search this page by word, meaning or context
          <input
            type="search"
            className="ui-control w-full"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        {query.trim() && (
          <ul>
            {page.items
              .filter((w) =>
                [w.lemma, w.sense, w.context].some((v) =>
                  v.toLowerCase().includes(query.trim().toLowerCase()),
                ),
              )
              .map((w) => (
                <li key={w.id} className="my-md">
                  <strong>{w.lemma}</strong> · {w.sense}
                  <p>{w.context}</p>
                </li>
              ))}
          </ul>
        )}
      </details>
      <WordCard card={card} index={index} count={page.items.length} shown={show} />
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
                if (index + 1 === page.items.length && page.nextCursor) setCursor(page.nextCursor);
                else setIndex(index + 1);
              }}
            >
              {index + 1 === page.items.length && !page.nextCursor
                ? "Finish practice"
                : "Next word"}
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
