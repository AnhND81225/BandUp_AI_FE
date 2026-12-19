import { tr } from "../../i18n";
import { useState } from "react";
import {
  importKnowledge,
  knowledgeCommand,
  type KnowledgeMetadata,
} from "../../services/knowledge";

export function KnowledgePipelineForm({
  sources,
  onSaved,
}: {
  sources: Array<{ id: string; title: string; rights_status: string }>;
  onSaved: () => void;
}) {
  const [metadata, setMetadata] = useState<KnowledgeMetadata>({
    sourceId: "",
    title: "",
    objective: "",
    skillId: "grammar.agreement",
    track: "Academic",
    language: "en",
    reviewerId: "",
  });
  const [operation, setOperation] = useState("import"),
    [file, setFile] = useState<File | null>(null),
    [chunks, setChunks] = useState("");
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      let result;
      if (operation === "import") {
        if (!file) throw new Error("Select a supported file.");
        result = await importKnowledge(metadata, file);
      } else
        result = await knowledgeCommand("/knowledge/generations", {
          metadata,
          chunkIds: chunks.split(/[\s,]+/).filter(Boolean),
        });
      setMessage(
        `Saved: ${JSON.stringify(result)}. Independent review is required before publication.`,
      );
      onSaved();
    } catch (reason) {
      setMessage(
        reason instanceof Error
          ? reason.message
          : "Unable to confirm the operation. Refresh saved jobs before retrying.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={submit}
      className="ui-panel border border-border rounded p-lg flex flex-col gap-md"
    >
      <h3 className="font-title text-title-lg">{tr("Create knowledge draft")}</h3>
      <p>
        Use sources with verified rights. Imports and generated drafts follow the independent review
        and publication workflow.
      </p>
      <label>
        {tr("Operation")}
        <select
          className="ui-control block max-w-full border border-border rounded p-sm"
          value={operation}
          onChange={(event) => setOperation(event.target.value)}
        >
          <option value="import">{tr("Import file")}</option>
          <option value="generate">Generate from reviewed evidence</option>
        </select>
      </label>
      <label>
        {tr("Verified source")}
        <select
          required
          className="ui-control block w-full min-w-0 max-w-full border border-border rounded p-sm"
          aria-label={tr("Verified source")}
          value={metadata.sourceId}
          onChange={(event) => setMetadata({ ...metadata, sourceId: event.target.value })}
        >
          <option value="">{tr("Choose source")}</option>
          {sources
            .filter((source) => source.rights_status === "VERIFIED")
            .map((source) => (
              <option key={source.id} value={source.id}>
                {source.title}
              </option>
            ))}
        </select>
      </label>
      <div className="grid sm:grid-cols-2 gap-md">
        {(
          [
            ["title", "Knowledge title", 200],
            ["objective", "Learning objective", 1000],
            ["skillId", "Registered skill ID", 80],
            ["language", "Language", 20],
            ["reviewerId", "Independent reviewer identity", 255],
          ] as const
        ).map(([key, label, max]) => (
          <label key={key}>
            {label}
            <input
              required
              maxLength={max}
              className="ui-control block w-full min-w-0 max-w-full border border-border rounded p-sm"
              value={metadata[key]}
              onChange={(event) => setMetadata({ ...metadata, [key]: event.target.value })}
            />
          </label>
        ))}
        <label>
          {tr("Track")}
          <select
            className="ui-control block max-w-full border border-border rounded p-sm"
            value={metadata.track}
            onChange={(event) => setMetadata({ ...metadata, track: event.target.value })}
          >
            <option>Academic</option>
            <option>General Training</option>
          </select>
        </label>
      </div>
      {operation === "import" ? (
        <label>
          TXT / Markdown / text PDF · 5MB maximum
          <input
            type="file"
            className="block w-full min-w-0 max-w-full"
            required
            accept=".txt,.md,.pdf"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
          <span className="block text-body-sm">
            PDF: at most 20 pages. Encrypted, scanned or active documents are unsupported.
          </span>
        </label>
      ) : (
        <>
          <label>
            Published chunk IDs (1–3, same source and skill)
            <textarea
              required
              className="ui-control block w-full min-w-0 max-w-full border border-border rounded p-sm"
              value={chunks}
              onChange={(event) => setChunks(event.target.value)}
              maxLength={120}
            />
          </label>
          <p className="text-body-sm">
            Generation uses the system AI budget. The provider may be disabled until final
            integration. Generated quotation checks require human semantic review and do not
            establish mastery.
          </p>
        </>
      )}
      <button
        disabled={busy}
        className="ui-button self-start border border-border rounded px-lg py-sm"
      >
        {busy ? tr("Saving…") : "Create draft"}
      </button>
      {message ? (
        <p role="status" className="break-words">
          {message}
        </p>
      ) : null}
    </form>
  );
}
