import { Upload } from "lucide-react";
import { StatusBadge, displayLabel } from "../../components/common/StatusBadge";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  knowledgeUploads,
  uploadKnowledge,
  knowledgeCommand,
  type KnowledgeUpload,
} from "../../services/knowledge";

export function KnowledgeUploadPanel() {
  const [file, setFile] = useState<File | null>(null);
  const [items, setItems] = useState<KnowledgeUpload[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [remove, setRemove] = useState<KnowledgeUpload | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function load() {
      try {
        const rows = await knowledgeUploads(controller.signal);
        if (controller.signal.aborted) return;
        setItems(rows);
        setError("");
        if (rows.some((row) => row.state === "PROCESSING")) timer = setTimeout(load, 3000);
      } catch (reason) {
        if (!controller.signal.aborted)
          setError(
            reason instanceof Error
              ? reason.message
              : "Document status is unavailable. Refresh before another action.",
          );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => {
      controller.abort();
      if (timer) clearTimeout(timer);
    };
  }, [refresh]);

  async function upload(event: FormEvent) {
    event.preventDefault();
    if (!file || busy) return;
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const saved = await uploadKnowledge(file);
      setItems((old) => [saved, ...old.filter((row) => row.id !== saved.id)]);
      setNotice(
        saved.state === "AVAILABLE"
          ? "This document is already available to AI."
          : saved.state === "FAILED"
            ? "This upload already exists. Inspect its failed job before retrying."
            : "Upload saved. AI can use it automatically when indexing finishes.",
      );
      setFile(null);
      if (input.current) input.current.value = "";
      setRefresh((n) => n + 1);
    } catch (reason) {
      setError(
        `${reason instanceof Error ? reason.message : "Upload could not be confirmed."} Refresh documents before submitting again.`,
      );
    } finally {
      setBusy(false);
    }
  }

  async function act(row: KnowledgeUpload, action: "retry" | "remove") {
    if (busy) return;
    setBusy(true);
    setNotice("");
    setError("");
    try {
      if (action === "retry")
        await knowledgeCommand(`/knowledge/ingestion-jobs/${row.jobId}/retry`, {
          expectedVersion: row.jobVersion,
          reason: "Administrator retried a failed direct document upload",
        });
      else
        await knowledgeCommand(`/knowledge/sources/${row.sourceId}/revoke`, {
          expectedVersion: row.sourceVersion,
          reason: "Administrator removed an uploaded document from shared RAG",
        });
      setRemove(null);
      setRefresh((n) => n + 1);
      setNotice(
        action === "retry"
          ? "Retry queued. Waiting for the saved indexing result."
          : "Document removed from RAG. Its history is retained.",
      );
    } catch (reason) {
      setError(
        `${reason instanceof Error ? reason.message : "Change could not be confirmed."} Refresh its saved state before retrying.`,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="flex flex-col gap-lg" aria-labelledby="rag-upload-title">
      <div>
        <h3 id="rag-upload-title" className="font-title text-title-lg">
          Documents for AI
        </h3>
        <p>
          Upload a document. AI can use it to support learners after indexing finishes. No separate
          source registration or review step.
        </p>
      </div>
      <form
        onSubmit={upload}
        className="admin-upload-form ui-panel border border-border rounded p-lg flex flex-col gap-md"
      >
        <label className="flex flex-col gap-xs">
          Document
          <input
            ref={input}
            type="file"
            required
            accept=".txt,.md,.pdf"
            disabled={busy}
            className="block w-full min-w-0 max-w-full"
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              setNotice("");
            }}
          />
        </label>
        <p className="text-body-sm text-on-surface-secondary">
          TXT, Markdown or text PDF · up to 5 MB and 20 PDF pages. Uploaded knowledge is shared with
          learners across skills and tracks.
        </p>
        <button
          type="submit"
          className="ui-button self-start bg-primary rounded px-lg py-sm"
          disabled={!file || busy}
        >
          <Upload size={16} aria-hidden /> {busy ? "Saving…" : "Upload and index"}
        </button>
      </form>
      <button
        type="button"
        className="ui-button self-start border border-border rounded px-lg py-sm"
        disabled={busy}
        onClick={() => {
          setLoading(true);
          setRefresh((n) => n + 1);
        }}
      >
        Refresh documents
      </button>
      {loading ? <p role="status">Loading document status…</p> : null}
      {notice ? <p role="status">{notice}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
      {!loading && !error && !items.length ? <p>No documents uploaded yet.</p> : null}
      {items.length ? (
        <p className="text-body-sm text-on-surface-secondary">Most recent 100 documents.</p>
      ) : null}
      <ul aria-label="Uploaded RAG documents" className="flex flex-col gap-md">
        {items.map((row) => (
          <li
            key={row.id}
            data-state={row.state}
            className="admin-document ui-panel border border-border rounded p-lg flex flex-col gap-sm"
          >
            <h4 className="font-title text-title-md break-words">{row.fileName}</h4>
            <p>
              {loading || error ? "Last confirmed state: " : ""}
              <StatusBadge
                state={row.state}
                label={
                  row.state === "AVAILABLE"
                    ? "Available to AI"
                    : row.state === "PROCESSING"
                      ? "Indexing"
                      : row.state === "REMOVED"
                        ? "Removed from RAG"
                        : "Indexing failed"
                }
              />{" "}
              · {row.indexedChunks}/{row.chunkCount} sections indexed
            </p>
            {row.errorCode ? (
              <p className="break-words">
                {displayLabel(row.errorCode)}. Check AI service availability before requesting a
                retry.
              </p>
            ) : null}
            <div className="flex flex-wrap gap-md">
              {row.state === "FAILED" ? (
                <button
                  type="button"
                  className="ui-button"
                  disabled={busy || loading || !!error}
                  onClick={() => void act(row, "retry")}
                >
                  Retry indexing
                </button>
              ) : null}
              {row.state !== "REMOVED" ? (
                <button
                  type="button"
                  className="ui-button ui-danger ui-danger"
                  disabled={busy || loading || !!error}
                  onClick={() => setRemove(row)}
                >
                  Remove from RAG
                </button>
              ) : null}
            </div>
            {remove?.id === row.id ? (
              <div role="region" aria-label="Confirm removal" className="flex flex-col gap-sm">
                <p>Stop using this document for learner answers? Saved history will remain.</p>
                <div className="flex gap-md">
                  <button
                    type="button"
                    className="ui-button"
                    disabled={busy}
                    onClick={() => void act(row, "remove")}
                  >
                    Confirm removal
                  </button>
                  <button
                    type="button"
                    className="ui-button"
                    disabled={busy}
                    onClick={() => setRemove(null)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
