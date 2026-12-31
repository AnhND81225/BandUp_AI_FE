import { tr } from "../../i18n";
import type { CoachEvidence } from "../../types/bandup";
import { useState } from "react";
import {
  knowledgePage,
  knowledgeDetail,
  type KnowledgeCard,
  type KnowledgeDetail,
} from "../../services/knowledge";

export function CoachReferences({ track, topic }: { track: string; topic?: string }) {
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [source, setSource] = useState<KnowledgeDetail>();
  const [choices, setChoices] = useState<KnowledgeCard[]>([]);
  async function openReference(card: KnowledgeCard) {
    setBusy(true);
    setSource(undefined);
    setNotice("");
    try {
      const detail = await knowledgeDetail(card.id);
      if (
        detail.id !== card.id ||
        detail.versionId !== card.versionId ||
        detail.track !== track ||
        !detail.chunks.length
      )
        throw new Error("Reference changed. Search again.");
      setSource(detail);
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function search() {
    setChoices([]);
    setSource(undefined);
    setBusy(true);
    setNotice("");
    try {
      const result = await knowledgePage({ track, query: query.trim() });
      const first = result.items[0];
      if (!first) {
        setNotice("No reviewed reference matched. Try a shorter phrase.");
        return;
      }
      setChoices(result.items.slice(0, 5));
      await openReference(first);
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="text-body-sm p-sm">
      <summary className="cursor-pointer font-semibold">
        {tr("Find a reviewed explanation")}
      </summary>
      {topic && (
        <button
          type="button"
          disabled={busy}
          className="ui-button mt-sm"
          onClick={() => {
            setChoices([]);
            setQuery(topic);
            setSource(undefined);
            setNotice("");
          }}
        >
          {tr("Use topic ·")} {topic}
        </button>
      )}
      <form
        className="flex flex-col gap-sm mt-sm"
        onSubmit={(e) => {
          e.preventDefault();
          void search();
        }}
      >
        <label>
          {tr("Topic across skills")}
          <input
            className="ui-control w-full"
            maxLength={100}
            disabled={busy}
            value={query}
            onChange={(e) => {
              setChoices([]);
              setQuery(e.target.value);
              setSource(undefined);
              setNotice("");
            }}
          />
        </label>
        <button className="ui-button" disabled={busy || query.trim().length < 2}>
          {busy ? "Looking up…" : "Find reference"}
        </button>
        {choices.length > 1 && (
          <div className="flex flex-col gap-xs" aria-label={tr("Matching references")}>
            {choices.map((card) => (
              <button
                key={card.id}
                type="button"
                disabled={busy}
                aria-pressed={source?.id === card.id}
                className="ui-button whitespace-normal text-left"
                onClick={() => void openReference(card)}
              >
                {card.title}
              </button>
            ))}
          </div>
        )}
        {notice && <p role="status">{notice}</p>}
        {source && (
          <article className="break-words">
            <strong>{source.title}</strong>
            <p>{source.objective}</p>
            <blockquote>
              {source.chunks[0].text.slice(0, 500)}
              {source.chunks[0].text.length > 500 ? "…" : ""}
            </blockquote>
            <small>
              {source.sourceLabel} · {source.attribution}
            </small>
          </article>
        )}
      </form>
    </details>
  );
}

export function ReplySources({ reply }: { reply: CoachEvidence }) {
  if (reply.groundingStatus !== "GROUNDED") return null;
  return (
    <div className="mt-sm flex flex-col gap-xs text-body-sm [overflow-wrap:anywhere]">
      {reply.providerMode === "POLICY" && <strong>{tr("No AI answer generated")}</strong>}
      {reply.providerMode === "SIMULATED" && <strong>{tr("Simulated reply")}</strong>}
      {reply.learnerContextNotice === "PROFILE_CONTEXT_UNAVAILABLE" && (
        <small>{tr("Your progress data was unavailable for this reply.")}</small>
      )}
      {reply.learnerContextNotice === "PROJECTION_INCOMPLETE" && (
        <small>{tr("Only part of your progress history was available.")}</small>
      )}
      {!!reply.citations?.length && (
        <details>
          <summary className="cursor-pointer font-semibold">
            {reply.responseKind && reply.responseKind !== "ANSWER"
              ? tr("Material checked (")
              : tr("Sources (")}
            {reply.citations.length})
          </summary>
          {reply.citations.map((c, i) => (
            <article key={c.chunkId + i} className="mt-sm border-t border-border pt-sm">
              <strong>{c.label || "Reference " + (i + 1)}</strong>
              <blockquote className="my-xs border-l-2 border-current pl-sm whitespace-pre-wrap">
                {c.quote}
              </blockquote>
              {c.attribution && <small className="block">{c.attribution}</small>}
              {c.url && /^https:\/\//i.test(c.url) && (
                <a className="ui-button mt-xs" href={c.url} target="_blank" rel="noreferrer">
                  {tr("Open source")}
                </a>
              )}
            </article>
          ))}
        </details>
      )}
    </div>
  );
}
