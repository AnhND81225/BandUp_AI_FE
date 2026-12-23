import { tr } from "../../i18n";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import { StatusBadge, displayLabel } from "../../components/common/StatusBadge";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  knowledgeUploads,
  uploadKnowledge,
  knowledgeCommand,
  type KnowledgeUpload,
} from "../../services/knowledge";

export function KnowledgeUploadPanel({ invalidateRetrieval }: { invalidateRetrieval: () => void }) {
  const availableIndexes = useRef("");
  const [file, setFile] = useState<File | null>(null);
  const [items, setItems] = useState<KnowledgeUpload[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [remove, setRemove] = useState<KnowledgeUpload | null>(null);
  const [filter, setFilter] = useState("ALL");
  const [writeError, setWriteError] = useState("");
  const visible = items.filter((row) => filter === "ALL" || row.state === filter);
  const stale = loading || !!error || !!writeError;
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (busy || writeError) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function load() {
      try {
        const rows = await knowledgeUploads(controller.signal);
        if (controller.signal.aborted) return;
        const available = rows
          .filter((row) => row.state === "AVAILABLE")
          .map((row) => row.indexId)
          .sort()
          .join(",");
        if (available !== availableIndexes.current) {
          availableIndexes.current = available;
          invalidateRetrieval();
        }
        setItems(rows);
        setRemove((previous) =>
          previous &&
          rows.some(
            (row) =>
              row.id === previous.id &&
              row.sourceId === previous.sourceId &&
              row.sourceVersion === previous.sourceVersion &&
              row.state === previous.state,
          )
            ? previous
            : null,
        );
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
  }, [refresh, busy, writeError, invalidateRetrieval]);

  async function upload(event: FormEvent) {
    event.preventDefault();
    if (!file || busy || stale) return;
    setRemove(null);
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
            : "Upload saved.",
      );
      setFile(null);
      setFilter("ALL");
      if (input.current) input.current.value = "";
      setLoading(true);
      setRefresh((n) => n + 1);
    } catch (reason) {
      setWriteError(
        `${reason instanceof Error ? reason.message : "Upload could not be confirmed."} Refresh documents before submitting again.`,
      );
    } finally {
      invalidateRetrieval();
      setBusy(false);
    }
  }

  async function act(row: KnowledgeUpload, action: "retry" | "remove") {
    if (busy || stale) return;
    setRemove(null);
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
      setLoading(true);
      setRefresh((n) => n + 1);
      setFilter("ALL");
      setNotice(
        action === "retry"
          ? "Retry requested."
          : "Document removed from RAG. Its history is retained.",
      );
    } catch (reason) {
      setWriteError(
        `${reason instanceof Error ? reason.message : "Change could not be confirmed."} Refresh its saved state before retrying.`,
      );
    } finally {
      invalidateRetrieval();
      setBusy(false);
    }
  }

  return (
    <section className="flex flex-col gap-lg" aria-labelledby="rag-upload-title">
      <div className="ui-section-head">
        <h3 id="rag-upload-title" className="font-title text-title-lg">
          {tr("Documents for AI")}
        </h3>
        <button
          type="button"
          className="ui-button"
          disabled={busy || loading}
          onClick={() => {
            invalidateRetrieval();
            setLoading(true);
            setWriteError("");
            setError("");
            setNotice("");
            setRemove(null);
            setRefresh((n) => n + 1);
          }}
        >
          {tr("Refresh documents")}
        </button>
      </div>
      {items.length > 0 && !stale && (
        <div className="rag-stats brand-grid" role="group" aria-label={tr("Recent documents")}>
          {(
            [
              ["AVAILABLE", "Ready for AI"],
              ["PROCESSING", "Indexing now"],
              ["FAILED", "Failed"],
            ] as const
          ).map(([state, label]) => (
            <article key={state}>
              <span>{label}</span>
              <strong>{items.filter((row) => row.state === state).length}</strong>
            </article>
          ))}
        </div>
      )}
      <form
        onSubmit={upload}
        className="admin-upload-form ui-panel border border-border rounded p-lg flex flex-col gap-md"
      >
        <label className="flex flex-col gap-xs">
          {tr("Document")}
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
          TXT, Markdown or text PDF · 5 MB max · up to 20 PDF pages. Indexed documents are shared
          with learners across skills and tracks.
        </p>
        <ActionPillButton
          type="submit"
          className="self-start"
          loading={busy}
          disabled={!file || stale}
        >
          {busy ? tr("Saving…") : "Upload and index"}
        </ActionPillButton>
      </form>
      {loading ? <p role="status">{tr("Loading document status…")}</p> : null}
      {notice ? <p role="status">{notice}</p> : null}
      {(writeError || error) && <p role="alert">{writeError || error}</p>}
      {!stale && !items.length ? <p>{tr("No documents uploaded yet.")}</p> : null}
      {items.length ? (
        <div className="ui-section-head">
          <p className="ui-muted">
            {tr("Showing")} {visible.length} of {items.length} {tr("recent documents")}
          </p>
          <select
            aria-label={tr("Document status")}
            value={filter}
            className="ui-control rounded-xl pl-md max-w-full"
            onChange={(e) => {
              setFilter(e.target.value);
              setRemove(null);
            }}
          >
            <option value="ALL">All statuses</option>
            <option value="AVAILABLE">{tr("Ready")}</option>
            <option value="PROCESSING">{tr("Processing")}</option>
            <option value="FAILED">{tr("Failed")}</option>
            <option value="REMOVED">{tr("Removed")}</option>
          </select>
        </div>
      ) : null}
      <ul aria-label={tr("Uploaded RAG documents")} className="flex flex-col gap-md">
        {visible.map((row) => (
          <li
            key={row.id}
            data-state={row.state}
            className="admin-document ui-panel border border-border rounded p-lg flex flex-col gap-sm"
          >
            <div className="ui-section-head">
              <h4 className="font-title text-title-md break-words">{row.fileName}</h4>
              <time className="ui-muted" dateTime={row.createdAt}>
                {new Date(row.createdAt).toLocaleDateString(undefined, { dateStyle: "medium" })}
              </time>
            </div>
            <p>
              {stale ? "Last confirmed state · " : ""}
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
              · {row.indexedChunks}/{row.chunkCount} {tr("sections indexed")}
            </p>
            {row.state === "PROCESSING" && row.chunkCount > 0 && (
              <progress
                className="w-full h-2 accent-primary"
                aria-label={"Indexed sections for " + row.fileName}
                max={row.chunkCount}
                value={row.indexedChunks}
              />
            )}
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
                  disabled={busy || stale}
                  onClick={() => void act(row, "retry")}
                >
                  {tr("Retry indexing")}
                </button>
              ) : null}
              {row.state !== "REMOVED" ? (
                <button
                  type="button"
                  className="ui-button ui-danger"
                  disabled={busy || stale}
                  onClick={() => setRemove(row)}
                >
                  {tr("Remove from RAG")}
                </button>
              ) : null}
            </div>
            {remove?.id === row.id ? (
              <div
                role="region"
                aria-label={tr("Confirm removal")}
                className="flex flex-col gap-sm"
              >
                <p>Stop using this document for learner answers? Saved history will remain.</p>
                <div className="flex flex-wrap gap-md">
                  <button
                    type="button"
                    className="ui-button ui-danger"
                    disabled={busy || stale}
                    onClick={() => void act(row, "remove")}
                  >
                    {tr("Confirm removal")}
                  </button>
                  <button
                    type="button"
                    className="ui-button"
                    disabled={busy}
                    onClick={() => setRemove(null)}
                  >
                    {tr("Cancel")}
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
