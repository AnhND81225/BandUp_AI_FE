import { ingestionMessage } from "./ingestionMessage";
import { ContentLibrary } from "./ContentLibrary";
import { tr } from "../../i18n";
import { DiagnosticBank } from "./DiagnosticBank";
import { SkillBankTemplates } from "./SkillBankTemplates";
import { GrammarDraft } from "./GrammarDraft";
import { ExamBank } from "./ExamBank";
import { StatusBadge, displayLabel } from "../../components/common/StatusBadge";
import { KnowledgeUploadPanel } from "./KnowledgeUploadPanel";
import { KnowledgePipelineForm } from "./KnowledgePipelineForm";
import { RagAdminView } from "./RagAdminView";
import { ReadingBank } from "./ReadingBank";
import { OwnerPracticePanel } from "./OwnerPracticePanel";
import { useCallback, useEffect, useState, useRef } from "react";
import { api } from "../../services/api";

import { BankReadiness, type BankStatus } from "./BankReadiness";
export interface Revision {
  bankStatus?: BankStatus;
  track?: string;
  type?: string;
  id: string;
  item_id?: string;
  document_id?: string;
  title: string;
  state: string;
  version: number;
  revision: number;
  author_id: string;
  reviewer_id: string | null;
  body?: { prompt: string };
  markdown?: string;
  approval_policy?: string;
}
export interface Source {
  expires_at?: string | null;
  checked_at?: string | null;
  id: string;
  title: string;
  rights_status: string;
  revision: number;
  author: string;
  uri: string;
  attribution: string;
  license: string;
  terms: string;
  reviewer_id: string | null;
  created_by: string;
  permission_ref: string;
  allowed_uses: string[];
}
export function ContentAdminView({ permissions }: { permissions: string[] }) {
  const [corpusRevision, setCorpusRevision] = useState(0);
  const invalidateRetrieval = useCallback(() => setCorpusRevision((n) => n + 1), []);
  const [sources, setSources] = useState<Source[]>([]);
  const [items, setItems] = useState<Revision[]>([]);
  const [knowledge, setKnowledge] = useState<Revision[]>([]);
  const [ingest, setIngest] = useState<
    { id: string; state: string; version: number; error_code: string | null }[]
  >([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [preview, setPreview] = useState("");
  const [evidence, setEvidence] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [reviewer, setReviewer] = useState("");
  const [license, setLicense] = useState("");
  const [terms, setTerms] = useState("");
  const [sourceTitle, setSourceTitle] = useState("");
  const [uri, setUri] = useState("");
  const [author, setAuthor] = useState("");
  const [permission, setPermission] = useState("");
  const [attribution, setAttribution] = useState("");
  const canAuthor = permissions.includes("content:author"),
    canReview = permissions.includes("content:review"),
    canPublish = permissions.includes("content:publish");
  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    setMessage("");
    Promise.all([
      api<Source[]>("/admin/content/knowledge/sources", { signal: controller.signal }),
      api<Revision[]>("/admin/content/items", { signal: controller.signal }),
      api<Revision[]>("/admin/content/knowledge/documents", { signal: controller.signal }),
      canPublish
        ? api<{ id: string; state: string; version: number; error_code: string | null }[]>(
            "/admin/content/knowledge/ingestion-jobs",
            { signal: controller.signal },
          )
        : Promise.resolve([]),
    ])
      .then(([s, i, k, j]) => {
        if (!controller.signal.aborted) {
          setSources(s);
          setItems(i);
          setKnowledge(k);
          setIngest(j);
        }
      })
      .catch((reason) => {
        if (!controller.signal.aborted)
          setMessage(reason.message || "Unable to load content governance.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [attempt, canPublish]);
  async function command(path: string, body: unknown) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      await api(path, {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify(body),
      });
      setAttempt((n) => n + 1);
      setPreview("");
    } catch (reason) {
      setMessage(
        reason instanceof Error
          ? reason.message
          : "Unable to confirm this command. Refresh current state before retrying.",
      );
    } finally {
      if (path.startsWith("/admin/content/knowledge/")) invalidateRetrieval();
      setBusy(false);
    }
  }
  async function inspect(row: Revision, kind: "content" | "knowledge") {
    try {
      const data = await api<Revision | { versions: Revision[] }>(
        kind === "content"
          ? `/admin/content/items/${row.item_id}/versions/${row.id}`
          : `/admin/content/knowledge/documents/${row.document_id}`,
      );
      const value = "versions" in data ? data.versions.find((v) => v.id === row.id) : data;
      setPreview(
        value?.type === "TRANSFER"
          ? JSON.stringify(value.body, null, 2)
          : value?.body?.prompt || value?.markdown || "Preview unavailable.",
      );
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : "Unable to load preview.");
    }
  }
  function cards(rows: Revision[], kind: "content" | "knowledge") {
    return rows.map((row) => {
      const base =
        kind === "content"
          ? `/admin/content/items/${row.item_id}/versions/${row.id}`
          : `/admin/content/knowledge/documents/${row.document_id}/versions/${row.id}`;
      return (
        <article
          key={row.id}
          id={
            kind === "content" && !(owner && row.approval_policy === "OWNER_APPROVAL")
              ? "revision-" + row.id
              : undefined
          }
          tabIndex={-1}
          className="content-target ui-panel p-lg rounded border border-border flex flex-col gap-sm"
        >
          <h4>
            {row.title} {tr("· Revision")} {row.revision}
          </h4>
          <p>
            <StatusBadge state={row.state} /> {tr("· Change version")} {row.version}
          </p>
          <p className="text-body-sm break-all">
            {tr("Reviewer identity:")} {row.reviewer_id}
          </p>
          <div className="flex flex-wrap gap-sm">
            <button className="ui-button" type="button" onClick={() => inspect(row, kind)}>
              {tr("Read revision")}
            </button>
            {canAuthor && row.state === "DRAFT" ? (
              <button
                className="ui-button"
                type="button"
                disabled={busy || !evidence.trim()}
                onClick={() =>
                  command(base + "/submit", { expectedVersion: row.version, reason: evidence })
                }
              >
                {tr("Submit for review")}
              </button>
            ) : null}
            {canReview && ["IN_REVIEW", "PENDING_REVIEW"].includes(row.state) ? (
              <>
                {[true, false].map((approved) => (
                  <button
                    className="ui-button"
                    key={String(approved)}
                    type="button"
                    disabled={busy || !evidence.trim()}
                    onClick={() =>
                      command(base + "/review", {
                        expectedVersion: row.version,
                        approved,
                        evidence,
                      })
                    }
                  >
                    {approved ? "Approve revision" : "Reject revision"}
                  </button>
                ))}
              </>
            ) : null}
            {canPublish && kind === "content" && ["APPROVED", "PUBLISHED"].includes(row.state) ? (
              <button
                className="ui-button"
                type="button"
                disabled={busy || !evidence.trim()}
                onClick={() =>
                  command(base + (row.state === "APPROVED" ? "/publish" : "/retire"), {
                    expectedVersion: row.version,
                    reason: evidence,
                  })
                }
              >
                {row.state === "APPROVED" ? "Publish revision" : "Retire revision"}
              </button>
            ) : null}
            {canPublish && kind === "knowledge" && ["APPROVED", "INDEXING"].includes(row.state) ? (
              <button
                className="ui-button"
                type="button"
                disabled={busy || !evidence.trim()}
                onClick={() =>
                  command(base + (row.state === "APPROVED" ? "/index" : "/publish"), {
                    expectedVersion: row.version,
                    reason: evidence,
                  })
                }
              >
                {row.state === "APPROVED" ? "Index reviewed knowledge" : "Publish complete index"}
              </button>
            ) : null}
          </div>
          {kind === "knowledge" ? (
            <>
              <p>
                {row.state === "PUBLISHED"
                  ? "Published index · source rights still enforced"
                  : row.state === "INDEXING"
                    ? "Indexing · unavailable until explicit publication"
                    : "Not indexed · unavailable for RAG."}
              </p>
              <a
                className="ui-button text-primary"
                href={`${base}/markdown`}
                target="_blank"
                rel="noreferrer"
              >
                {tr("Open versioned Markdown")}
              </a>
            </>
          ) : null}
        </article>
      );
    });
  }
  const owner = permissions.includes("content:owner-publish");
  const [tool, setTool] = useState("Library");
  const advanced = useRef<HTMLDetailsElement>(null);
  const tools = [
    "Library",
    "Reading",
    "Listening",
    "Diagnostics",
    ...(canAuthor ? ["Templates", "Grammar"] : []),
    ...(canReview || canPublish ? ["Mock exams"] : []),
    ...(owner ? ["Writing imports"] : []),
    ...(canPublish ? ["AI documents"] : []),
  ];
  function manage(row: Revision) {
    if (row.type === "READING" || row.type === "LISTENING")
      setTool(row.type === "READING" ? "Reading" : "Listening");
    else if (owner && row.approval_policy === "OWNER_APPROVAL") setTool("Writing imports");
    else if (advanced.current) advanced.current.open = true;
    requestAnimationFrame(() => {
      const target = document.getElementById("revision-" + row.id);
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: "center" });
    });
  }
  const inputClass = "w-full p-sm border border-border rounded bg-surface";
  return (
    <section className="flex flex-col gap-lg">
      <nav className="content-tools" aria-label={tr("Content tools")}>
        {tools.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={name === tool}
            onClick={() => setTool(name)}
          >
            {tr(name)}
          </button>
        ))}
      </nav>
      <div hidden={tool !== "Library"}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2>{tr("Revision library")}</h2>
          <button
            className="ui-button"
            type="button"
            disabled={busy}
            onClick={() => setAttempt((n) => n + 1)}
          >
            {tr("Refresh library")}
          </button>
        </div>
        {busy ? (
          <p role="status">{tr("Loading revisions…")}</p>
        ) : message ? (
          <p role="alert">{message}</p>
        ) : null}
        <div hidden={busy || !!message}>
          <ContentLibrary items={items} manage={manage} owner={owner} />
          <BankReadiness items={items} />
        </div>
      </div>
      <div hidden={tool !== "Diagnostics"}>
        <DiagnosticBank
          sources={sources}
          canAuthor={canAuthor}
          revision={attempt}
          refresh={() => setAttempt((n) => n + 1)}
        />
      </div>
      <div hidden={tool !== "Templates"}>
        {canAuthor && (
          <SkillBankTemplates sources={sources} refresh={() => setAttempt((n) => n + 1)} />
        )}
      </div>
      <div hidden={tool !== "Reading"}>
        <ReadingBank
          sources={sources}
          rows={items.filter((row) => row.type === "READING")}
          permissions={permissions}
          loading={busy}
          loadError={message}
          refresh={() => setAttempt((n) => n + 1)}
        />
      </div>
      <div hidden={tool !== "Listening"}>
        <ReadingBank
          listening
          sources={sources}
          rows={items.filter((row) => row.type === "LISTENING")}
          permissions={permissions}
          loading={busy}
          loadError={message}
          refresh={() => setAttempt((n) => n + 1)}
        />
      </div>
      <div hidden={tool !== "Mock exams"}>
        {(canReview || canPublish) && (
          <ExamBank items={items} review={canReview} publish={canPublish} />
        )}
      </div>
      <div hidden={tool !== "Grammar"}>
        {canAuthor && <GrammarDraft sources={sources} refresh={() => setAttempt((n) => n + 1)} />}
      </div>
      <div hidden={tool !== "AI documents"}>
        {canPublish ? <KnowledgeUploadPanel invalidateRetrieval={invalidateRetrieval} /> : null}
      </div>
      <div hidden={tool !== "Writing imports"}>
        {owner ? (
          <OwnerPracticePanel rows={items} onSaved={() => setAttempt((n) => n + 1)} />
        ) : null}
      </div>
      <details ref={advanced}>
        <summary className="ui-button cursor-pointer">{tr("Advanced content workflows")}</summary>
        <div className="flex flex-col gap-lg pt-lg">
          {canAuthor ? (
            <KnowledgePipelineForm sources={sources} onSaved={() => setAttempt((n) => n + 1)} />
          ) : null}
          <RagAdminView permissions={permissions} corpusRevision={corpusRevision} />
          <p>
            Review source permissions and the full revision before recording a decision. The server
            requires the assigned reviewer and rejects self-approval.
          </p>
          <label>
            Decision evidence or operation reason
            <textarea
              value={evidence}
              maxLength={2000}
              onChange={(e) => setEvidence(e.target.value)}
              className={`ui-control ${inputClass}`}
            />
          </label>
          {message ? <p role="alert">{message}</p> : null}
          {busy ? <p role="status">Processing content request…</p> : null}
          <button
            className="ui-button"
            type="button"
            disabled={busy}
            onClick={() => setAttempt((n) => n + 1)}
          >
            {tr("Refresh content")}
          </button>
          {preview ? (
            <section
              className="p-lg bg-background whitespace-pre-wrap break-words"
              aria-label={tr("Revision preview")}
            >
              {preview}
            </section>
          ) : null}
          {canPublish ? (
            <section>
              <h3>{tr("Ingestion jobs")}</h3>
              {ingest.map((job) => (
                <article key={job.id} className="ui-panel border border-border p-md">
                  <p>
                    {job.id} · <StatusBadge state={job.state} />{" "}
                    {job.error_code && ingestionMessage(job.error_code)}
                  </p>
                  {["FAILED", "CANCELLED"].includes(job.state) ? (
                    <button
                      className="ui-button"
                      disabled={busy || !evidence.trim()}
                      onClick={() =>
                        command(`/admin/content/knowledge/ingestion-jobs/${job.id}/retry`, {
                          expectedVersion: job.version,
                          reason: evidence,
                        })
                      }
                    >
                      {tr("Retry ingestion")}
                    </button>
                  ) : null}
                </article>
              ))}
            </section>
          ) : null}
          <h3>{tr("Sources")}</h3>
          {!sources.length ? (
            <p>{tr("No sources registered.")}</p>
          ) : (
            sources.map((source) => (
              <article key={source.id} className="ui-panel p-lg border border-border rounded">
                <h4>
                  {source.title} · <StatusBadge state={source.rights_status} />
                </h4>
                <p>
                  {source.author} · {source.permission_ref}
                </p>
                <p className="break-all">
                  {tr("Provenance:")} {source.uri}
                </p>
                <p>
                  {tr("Attribution:")} {source.attribution}
                </p>
                <p>
                  {tr("License:")} {source.license}
                </p>
                <p>
                  {tr("Terms:")} {source.terms}
                </p>
                <p>
                  {tr("Requested uses:")} {source.allowed_uses.map(displayLabel).join(", ")}
                </p>
                <p className="break-all">
                  {tr("Assigned reviewer:")} {source.reviewer_id}
                </p>
                {canPublish && source.rights_status === "VERIFIED" ? (
                  <button
                    className="ui-button"
                    type="button"
                    disabled={busy || !evidence.trim()}
                    onClick={() =>
                      command(`/admin/content/knowledge/sources/${source.id}/revoke`, {
                        expectedVersion: source.revision,
                        reason: evidence,
                      })
                    }
                  >
                    {tr("Revoke source rights")}
                  </button>
                ) : null}
                {canReview && source.rights_status === "UNKNOWN" ? (
                  <div className="flex gap-md">
                    {[true, false].map((approved) => (
                      <button
                        className="ui-button"
                        key={String(approved)}
                        type="button"
                        disabled={busy || !evidence.trim()}
                        onClick={() =>
                          command(`/admin/content/knowledge/sources/${source.id}/review`, {
                            expectedVersion: source.revision,
                            approved,
                            evidence,
                          })
                        }
                      >
                        {approved ? "Verify source rights" : "Reject source rights"}
                      </button>
                    ))}
                  </div>
                ) : null}
              </article>
            ))
          )}
          {canAuthor ? (
            <>
              <form
                className="flex flex-col gap-sm"
                onSubmit={(e) => {
                  e.preventDefault();
                  void command("/admin/content/knowledge/sources", {
                    uri,
                    title: sourceTitle,
                    author,
                    allowedUses: ["DISPLAY", "TEACH", "EMBED"],
                    license,
                    terms,
                    permissionRef: permission,
                    attribution,
                    reviewerId: reviewer,
                  });
                }}
              >
                <h3>Register source for independent rights review</h3>
                {[
                  ["Source title", sourceTitle, setSourceTitle],
                  ["Provenance HTTPS link or original-content URN", uri, setUri],
                  ["Author", author, setAuthor],
                  ["License or rights basis", license, setLicense],
                  ["Allowed-use terms", terms, setTerms],
                  ["Permission evidence reference", permission, setPermission],
                  ["Attribution", attribution, setAttribution],
                  ["Assigned reviewer identity", reviewer, setReviewer],
                ].map(([label, value, setter]) => (
                  <label key={String(label)}>
                    {String(label)}
                    <input
                      required
                      maxLength={1000}
                      className={`ui-control ${inputClass}`}
                      value={String(value)}
                      onChange={(e) => (setter as (value: string) => void)(e.target.value)}
                    />
                  </label>
                ))}
                <button className="ui-button" disabled={busy} type="submit">
                  {tr("Register unverified source")}
                </button>
              </form>
              <form
                className="flex flex-col gap-sm"
                onSubmit={(e) => {
                  e.preventDefault();
                  void command("/admin/content/items", {
                    sourceId,
                    skillId: "writing.task2",
                    track: "Academic",
                    type: "WRITING_TASK_2",
                    language: "en",
                    title,
                    objective: "Develop a supported response",
                    difficulty: "uncalibrated-practice",
                    prompt,
                    minutes: 40,
                    minWords: 250,
                    reviewerId: reviewer,
                  });
                }}
              >
                <h3>{tr("New Writing Task 2 revision")}</h3>
                <label htmlFor="content-source">{tr("Source")}</label>
                <select
                  id="content-source"
                  required
                  value={sourceId}
                  onChange={(e) => setSourceId(e.target.value)}
                  className={`ui-control ${inputClass}`}
                >
                  <option value="">{tr("Choose a source")}</option>
                  {sources.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
                <label>
                  {tr("Title")}
                  <input
                    required
                    maxLength={200}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className={`ui-control ${inputClass}`}
                  />
                </label>
                <label>
                  {tr("Prompt")}
                  <textarea
                    required
                    maxLength={16000}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    className={`ui-control ${inputClass}`}
                  />
                </label>
                <label>
                  {tr("Assigned reviewer identity")}
                  <input
                    required
                    value={reviewer}
                    onChange={(e) => setReviewer(e.target.value)}
                    className={`ui-control ${inputClass}`}
                  />
                </label>
                <button className="ui-button" disabled={busy} type="submit">
                  {tr("Create draft revision")}
                </button>
              </form>
            </>
          ) : null}
          <h3>{tr("Assigned content revisions")}</h3>
          {cards(
            items.filter(
              (row) =>
                row.type !== "READING" &&
                row.type !== "LISTENING" &&
                (row.approval_policy !== "OWNER_APPROVAL" || row.state === "PUBLISHED"),
            ),
            "content",
          )}
          {!items.length ? <p>{tr("No revisions available.")}</p> : null}
          <h3>Assigned knowledge revisions</h3>
          {cards(knowledge, "knowledge")}
          {!knowledge.length ? <p>No knowledge revisions available.</p> : null}
        </div>
      </details>
    </section>
  );
}
