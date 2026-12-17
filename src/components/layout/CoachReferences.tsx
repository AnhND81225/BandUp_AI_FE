import { useState } from "react";
import { knowledgePage, knowledgeDetail, type KnowledgeDetail } from "../../services/knowledge";

export function CoachReferences({ track, topic }: { track: string; topic?: string }) {
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [source, setSource] = useState<KnowledgeDetail>();
  async function search() {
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
      const detail = await knowledgeDetail(first.id);
      if (detail.versionId !== first.versionId || detail.track !== track || !detail.chunks.length)
        throw new Error("Reference changed. Search again.");
      setSource(detail);
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="text-body-sm p-sm">
      <summary className="cursor-pointer font-semibold">Find a reviewed explanation</summary>
      {topic && (
        <button
          type="button"
          disabled={busy}
          className="ui-button mt-sm"
          onClick={() => {
            setQuery(topic);
            setSource(undefined);
            setNotice("");
          }}
        >
          Use topic · {topic}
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
          Topic across skills
          <input
            className="ui-control w-full"
            maxLength={100}
            disabled={busy}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSource(undefined);
              setNotice("");
            }}
          />
        </label>
        <button className="ui-button" disabled={busy || query.trim().length < 2}>
          {busy ? "Looking up…" : "Find reference"}
        </button>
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
