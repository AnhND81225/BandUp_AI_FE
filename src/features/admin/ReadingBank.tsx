import { tr } from "../../i18n";
import { useState } from "react";
import { api } from "../../services/api";
import { useSessionSubject } from "../auth/AuthGate";
import { StatusBadge, displayLabel } from "../../components/common/StatusBadge";
import type { Revision, Source } from "./ContentAdminView";
import { ReadingDraft, type ReadingBody } from "./ReadingDraft";
import "./reading-bank.css";

type Detail = Revision & {
  body: ReadingBody;
  source_id: string;
  track: string;
  objective: string;
  difficulty: string;
};
type Props = {
  listening?: boolean;
  sources: Source[];
  rows: Revision[];
  permissions: string[];
  loading: boolean;
  loadError: string;
  refresh: () => void;
};
const actions = {
  submit: ["Submit for review", "IN_REVIEW"],
  approve: ["Approve Reading", "APPROVED"],
  reject: ["Reject Reading", "REJECTED"],
  publish: ["Publish Reading", "PUBLISHED"],
  retire: ["Retire Reading", "RETIRED"],
} as const;
type Action = keyof typeof actions;
const path = (r: Revision) => "/admin/content/items/" + r.item_id + "/versions/" + r.id;

export function ReadingBank({
  sources,
  rows,
  permissions,
  loading,
  loadError,
  refresh,
  listening = false,
}: Props) {
  const name = listening ? "Listening" : "Reading";
  const noun = listening ? "recordings" : "passages";
  const [draftId, setDraftId] = useState(0);
  const actor = useSessionSubject();
  const [creating, setCreating] = useState(false),
    [detail, setDetail] = useState<Detail | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [reason, setReason] = useState("");
  const author = permissions.includes("content:author");
  const eligible = sources.filter(
    (s) =>
      s.allowed_uses?.includes("DISPLAY") &&
      (!s.expires_at || Date.parse(s.expires_at) > Date.now()) &&
      (s.rights_status === "UNKNOWN" || (s.rights_status === "VERIFIED" && s.checked_at)),
  );
  const source = eligible.find((s) => s.id === detail?.source_id);
  const verified = source?.rights_status === "VERIFIED";
  const locked = busy || loading;
  function reload(message: string) {
    setDetail(null);
    setError("");
    setNotice(message);
    refresh();
  }
  async function inspect(row: Revision) {
    setBusy(true);
    setDetail(null);
    setError("");
    setNotice("");
    setReason("");
    try {
      const v = await api<Detail>(path(row));
      if (
        v.type !== (listening ? "LISTENING" : "READING") ||
        v.id !== row.id ||
        v.item_id !== row.item_id ||
        v.version !== row.version ||
        v.state !== row.state ||
        !v.body?.questions?.length ||
        (listening ? !v.body.wave || !v.body.transcript?.length : !v.body.vocabulary?.length) ||
        v.body.questions.some(
          (q) =>
            (listening
              ? !v.body.transcript[v.body.cueByQuestion?.[q.id]]
              : !v.body.evidence?.[q.id]?.quote) || !q.choices[q.answer],
        )
      )
        throw new Error(name + " revision changed or incomplete. Refresh the list.");
      setDetail(v);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not open the revision.");
    } finally {
      setBusy(false);
    }
  }
  async function decide(action: Action) {
    if (!detail || locked || !reason.trim()) return;
    const review = action === "approve" || action === "reject";
    setBusy(true);
    setError("");
    try {
      const response = await api<{ versionId: string; state: string; version: number }>(
        path(detail) + "/" + (review ? "review" : action),
        {
          method: "POST",
          headers: { "Idempotency-Key": crypto.randomUUID() },
          body: JSON.stringify({
            expectedVersion: detail.version,
            ...(review
              ? { approved: action === "approve", evidence: reason.trim() }
              : { reason: reason.trim() }),
          }),
        },
      );
      if (
        response.versionId !== detail.id ||
        response.state !== actions[action][1] ||
        response.version !== detail.version + 1
      )
        throw new Error("Change unconfirmed. Refresh the list before retrying.");
      reload(detail.title + " · " + displayLabel(response.state));
    } catch (e) {
      setDetail(null);
      setError(e instanceof Error ? e.message : "Refresh before retrying.");
    } finally {
      setBusy(false);
    }
  }
  const options: Action[] = [];
  if (detail) {
    if (author && detail.author_id === actor && detail.state === "DRAFT") options.push("submit");
    if (
      permissions.includes("content:review") &&
      detail.state === "IN_REVIEW" &&
      detail.reviewer_id === actor &&
      detail.author_id !== actor
    )
      options.push("approve", "reject");
    if (permissions.includes("content:publish")) {
      if (detail.state === "APPROVED") options.push("publish");
      if (detail.state === "PUBLISHED") options.push("retire");
    }
  }
  return (
    <section className="reading-bank bank-stack ui-panel" aria-label={name + " bank"}>
      <div className="bank-row">
        <h3>
          {name} {tr("bank")}
        </h3>
        {author && (
          <button
            className="ui-button"
            aria-expanded={creating}
            onClick={() => setCreating(!creating)}
          >
            {creating ? "Hide editor" : listening ? "New recording" : "New passage"}
          </button>
        )}
        <button className="ui-button" disabled={locked} onClick={() => reload("")}>
          {tr("Refresh")} {noun}
        </button>
      </div>
      {loading ? (
        <p role="status">
          {tr("Loading")} {noun}…
        </p>
      ) : loadError ? (
        <p role="alert">{loadError}</p>
      ) : (
        <p>
          {rows.length} {name} {tr("revisions ·")}{" "}
          {eligible.filter((s) => s.rights_status === "VERIFIED").length}{" "}
          {tr("verified display sources")}
        </p>
      )}
      {author && (
        <div hidden={!creating}>
          {!eligible.length && !loading && (
            <p>
              Register a source with display rights under Advanced content workflows. RAG uploads
              alone cannot be used for graded practice.
            </p>
          )}
          <ReadingDraft
            listening={listening}
            sources={eligible}
            saved={() => {
              setCreating(false);
              setDraftId((n) => n + 1);
              reload(name + " draft saved. Open the revision to submit it for review.");
            }}
            key={draftId}
          />
        </div>
      )}
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      {rows.map((row) => (
        <div
          className="bank-row content-target"
          key={row.id}
          id={"revision-" + row.id}
          tabIndex={-1}
        >
          <strong>
            {row.title} · v{row.revision}
          </strong>
          <StatusBadge state={row.state} />
          <button className="ui-button" disabled={locked} onClick={() => inspect(row)}>
            {tr("Preview")} {row.title}
          </button>
        </div>
      ))}
      {detail && (
        <article className="bank-stack bank-entry">
          <h4>
            {detail.title} · {detail.track} · {detail.difficulty} · {detail.body.minutes}{" "}
            {tr("min")}
          </h4>
          <p>{detail.objective}</p>
          <p>
            {tr("Source ·")} {source?.title ?? detail.source_id} ·{" "}
            {verified ? "Verified" : "Display rights unavailable"}
          </p>
          <p>
            {tr("Reviewer ·")} {detail.reviewer_id}
          </p>
          <p>
            {tr("Coverage ·")} {detail.body.coverageReviewRef} {tr("· Review after")}{" "}
            {detail.body.reviewAfterDays} {tr("days")}
          </p>
          <p style={{ whiteSpace: "pre-wrap" }}>{detail.body.prompt}</p>
          {listening && (
            <>
              <audio
                controls
                className="w-full"
                aria-label={tr("Review recording")}
                src={"data:audio/wav;base64," + detail.body.wave}
              />
              <ol className="list-decimal pl-lg">
                {detail.body.transcript.map((c) => (
                  <li key={c.startMs}>
                    {c.startMs}–{c.endMs} ms · {c.text}
                  </li>
                ))}
              </ol>
            </>
          )}
          {detail.body.questions.map((q, i) => (
            <section key={q.id} className="bank-entry">
              <h4>
                {i + 1}. {q.prompt}
              </h4>
              <ol className="list-decimal pl-lg">
                {q.choices.map((choice, j) => (
                  <li key={j}>
                    {choice}
                    {j === q.answer && <strong> {tr("· Correct")}</strong>}
                  </li>
                ))}
              </ol>
              <p>{q.explanation}</p>
              {listening ? (
                <p>
                  {tr("Transcript line")} {detail.body.cueByQuestion[q.id] + 1}
                </p>
              ) : (
                <blockquote>
                  {displayLabel(detail.body.evidence[q.id].kind)} · “
                  {detail.body.evidence[q.id].quote}”
                </blockquote>
              )}
            </section>
          ))}
          {!listening && <h4>{tr("Vocabulary")}</h4>}
          {!listening &&
            detail.body.vocabulary.map((word, i) => (
              <p key={i}>
                <strong>{word.lemma}</strong> · {word.sense}
                <br />
                {word.context}
                {[word.topic, word.ipa, word.collocation].some(Boolean) && (
                  <span className="block">
                    {[word.topic, word.ipa, word.collocation].filter(Boolean).join(" · ")}
                  </span>
                )}
              </p>
            ))}
          {options.length > 0 && (
            <>
              <label>
                {name} {tr("decision evidence or reason")}
                <textarea
                  maxLength={2000}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
              <div className="bank-row">
                {options.map((action) => (
                  <button
                    key={action}
                    className="ui-button"
                    disabled={locked || !reason.trim() || (!verified && action !== "retire")}
                    onClick={() => decide(action)}
                  >
                    {actions[action][0].replace("Reading", name)}
                  </button>
                ))}
              </div>
            </>
          )}
        </article>
      )}
    </section>
  );
}
