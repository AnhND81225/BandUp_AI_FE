import { StudyStudio } from "../knowledge/StudyStudio";
import { useEffect, useState } from "react";
import { api } from "../../services/api";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import type { Word } from "./Vocabulary";

type Card = Word & { id: string; revision: number };
export function DueReview() {
  const [queue, setQueue] = useState<Card[]>(),
    [index, setIndex] = useState(0),
    [shown, setShown] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [refresh, setRefresh] = useState(0),
    [receipt, setReceipt] = useState("");
  useEffect(() => {
    const c = new AbortController();
    setQueue(undefined);
    setIndex(0);
    setShown(false);
    setError("");
    setReceipt("");
    api<{ items: Card[] }>("/profile/vocabulary/due", { signal: c.signal })
      .then(({ items }) => {
        if (!c.signal.aborted) setQueue(items);
      })
      .catch((e) => {
        if (!c.signal.aborted) setError(e.message);
      });
    return () => c.abort();
  }, [refresh]);
  const card = queue?.[index];
  async function rate(rating: string) {
    if (!card || busy) return;
    setBusy(true);
    try {
      const result = await api<{ id: string; revision: number; nextReviewAt: string }>(
        "/profile/vocabulary/" + card.id + "/review",
        {
          method: "POST",
          headers: { "Idempotency-Key": crypto.randomUUID() },
          body: JSON.stringify({ rating, expectedRevision: card.revision }),
        },
      );
      if (
        result.id !== card.id ||
        result.revision !== card.revision + 1 ||
        !Number.isFinite(Date.parse(result.nextReviewAt))
      )
        throw new Error("Review not confirmed.");
      setReceipt(card.lemma + " · Next review " + new Date(result.nextReviewAt).toLocaleString());
      setShown(false);
      setQueue(queue?.filter((item) => item.id !== card.id));
      setIndex(0);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex flex-col gap-md" aria-live="polite">
      {receipt && <p>{receipt}</p>}
      {error ? (
        <p role="alert">{error}</p>
      ) : !queue ? (
        <p>Checking your schedule…</p>
      ) : card ? (
        <StudyStudio
          items={queue.map((item) => item.lemma)}
          index={index}
          disabled={busy}
          choose={(i) => {
            setIndex(i);
            setShown(false);
          }}
        >
          <span className="study-topic">{queue.length} remaining · Scheduled review</span>
          <h2>{card.lemma}</h2>
          <blockquote>{card.context}</blockquote>
          {shown ? (
            <>
              <div className="study-rule">
                <p className="study-topic">Meaning</p>
                <strong>{card.sense}</strong>
              </div>
              <div className="study-ratings">
                {["Again", "Good", "Easy"].map((label) => (
                  <button
                    className="ui-button"
                    key={label}
                    disabled={busy}
                    onClick={() => rate(label.toUpperCase())}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <ActionPillButton onClick={() => setShown(true)}>Show meaning</ActionPillButton>
          )}
        </StudyStudio>
      ) : (
        <p>{receipt ? "Review complete." : "No cards due right now."}</p>
      )}
      {(error || (queue && !card)) && (
        <button className="ui-button" onClick={() => setRefresh(refresh + 1)}>
          Check due cards
        </button>
      )}
    </div>
  );
}
