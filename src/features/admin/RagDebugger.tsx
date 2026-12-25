import { tr } from "../../i18n";
import { StatusBadge, displayLabel } from "../../components/common/StatusBadge";
import { useState } from "react";
import { previewRetrieval, type RagPreview } from "../../services/knowledge";

export function RagDebugger({ corpusRevision }: { corpusRevision: number }) {
  const [query, setQuery] = useState(""),
    [skill, setSkill] = useState("grammar.agreement"),
    [track, setTrack] = useState("Academic"),
    [language, setLanguage] = useState("en"),
    [policy, setPolicy] = useState("hybrid-rrf-v1"),
    [target, setTarget] = useState("");
  const [synthetic, setSynthetic] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [preview, setPreview] = useState<{ revision: number; data: RagPreview } | null>(null);
  // A response arriving after revocation belongs to the previous corpus.
  const result = preview?.revision === corpusRevision ? preview.data : null;
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setPreview(null);
    try {
      const data = await previewRetrieval({
        synthetic,
        queryText: query,
        skillId: skill,
        track,
        language,
        policy,
        targetIndex: target || null,
      });
      setPreview({ revision: corpusRevision, data });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Preview unavailable.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={submit}
      onChange={() => {
        setPreview(null);
        setError("");
      }}
      className="ui-panel border border-border rounded p-lg flex flex-col gap-md"
    >
      <h3 className="font-title text-title-lg">{tr("Synthetic retrieval debugger")}</h3>
      <p>
        Query embeddings use the system AI budget. Do not enter learner text or private information.
      </p>
      <fieldset disabled={busy} className="flex min-w-0 flex-col gap-md">
        <label>
          {tr("Synthetic query")}
          <textarea
            required
            maxLength={1000}
            className="ui-control block w-full min-w-0 max-w-full border border-border rounded p-sm"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <div className="grid sm:grid-cols-2 gap-md">
          {(
            [
              ["Skill ID", skill, setSkill],
              ["Language", language, setLanguage],
              ["Optional shadow index ID", target, setTarget],
            ] as const
          ).map(([label, value, setter]) => (
            <label key={label}>
              {label}
              <input
                required={label !== "Optional shadow index ID"}
                className="ui-control block w-full min-w-0 max-w-full border border-border rounded p-sm"
                maxLength={80}
                value={value}
                onChange={(event) => setter(event.target.value)}
              />
            </label>
          ))}
          <label>
            {tr("Track")}
            <select
              className="ui-control block max-w-full border border-border rounded p-sm"
              value={track}
              onChange={(event) => setTrack(event.target.value)}
            >
              <option>Academic</option>
              <option>General Training</option>
            </select>
          </label>
          <label>
            {tr("Candidate policy")}
            <select
              className="ui-control block max-w-full border border-border rounded p-sm"
              value={policy}
              onChange={(event) => setPolicy(event.target.value)}
            >
              <option value="hybrid-rrf-v1">Hybrid RRF v1</option>
              <option value="exact-v1">Exact baseline</option>
            </select>
          </label>
        </div>
        <label>
          <input
            type="checkbox"
            required
            checked={synthetic}
            onChange={(event) => setSynthetic(event.target.checked)}
          />{" "}
          This is synthetic, non-private evaluation text.
        </label>
      </fieldset>
      <button
        disabled={busy}
        className="ui-button self-start border border-border rounded px-lg py-sm"
      >
        {busy ? "Retrieving…" : "Preview eligible evidence"}
      </button>
      {error ? <p role="alert">{error}</p> : null}
      {preview && !result && (
        <p role="status">
          {tr("Documents changed. Run the preview again to check current evidence.")}
        </p>
      )}
      {result ? (
        <section aria-label={tr("Retrieval result")}>
          <p>
            <StatusBadge state={result.status} /> · {displayLabel(result.providerMode)}{" "}
            {tr("· retrieval")} {result.retrievalMs}ms · {result.policy}
          </p>
          <p className="break-all">
            {tr("Usage call:")} {result.callId} · {JSON.stringify(result.accounting)}
          </p>
          {result.hits.map((hit) => (
            <article key={hit.chunkId} className="border-t border-border p-md">
              <h4>
                {hit.label} / {hit.section}
              </h4>
              <p className="whitespace-pre-wrap break-words">{hit.text}</p>
              <p>{hit.attribution}</p>
              <p className="text-body-sm break-all">
                {tr("Chunk")} {hit.chunkId} {tr("· version")} {hit.documentVersionId}
              </p>
            </article>
          ))}
        </section>
      ) : null}
    </form>
  );
}
