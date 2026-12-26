import { Benchmark, DatasetManager } from "./RagBenchmark";
import { tr } from "../../i18n";
import { StatusBadge, displayLabel } from "../../components/common/StatusBadge";
import { useState } from "react";
import {
  knowledgeCommand,
  type RagCase,
  type RagReport,
  type RagGate,
} from "../../services/knowledge";

function ReviewAction({
  path,
  version,
  report,
  onSaved,
}: {
  path: string;
  version: number;
  report?: boolean;
  onSaved: () => void;
}) {
  const [evidence, setEvidence] = useState(""),
    [approved, setApproved] = useState(true),
    [groundedness, setGroundedness] = useState(""),
    [citations, setCitations] = useState("");
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  return (
    <form
      className="flex flex-col gap-sm"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setMessage("");
        try {
          await knowledgeCommand(path, {
            expectedVersion: version,
            approved,
            evidence,
            groundedness: report ? Number(groundedness) : null,
            citationValidity: report ? Number(citations) : null,
          });
          onSaved();
        } catch (error) {
          setMessage(error instanceof Error ? error.message : "Review could not be confirmed.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        {tr("Independent review evidence")}
        <textarea
          required
          maxLength={2000}
          value={evidence}
          onChange={(event) => setEvidence(event.target.value)}
          className="ui-control block w-full min-w-0 max-w-full border border-border rounded p-sm"
        />
      </label>
      {report ? (
        <div className="flex flex-wrap gap-md">
          <label>
            Measured groundedness (0–1)
            <input
              required
              type="number"
              min={0}
              max={1}
              step="any"
              value={groundedness}
              onChange={(event) => setGroundedness(event.target.value)}
              className="ui-control block max-w-full border border-border rounded p-sm"
            />
          </label>
          <label>
            Measured citation validity (0–1)
            <input
              required
              type="number"
              min={0}
              max={1}
              step="any"
              value={citations}
              onChange={(event) => setCitations(event.target.value)}
              className="ui-control block max-w-full border border-border rounded p-sm"
            />
          </label>
        </div>
      ) : null}
      <label>
        {tr("Decision")}
        <select
          value={String(approved)}
          onChange={(event) => setApproved(event.target.value === "true")}
          className="ui-control block max-w-full border border-border rounded p-sm"
        >
          <option value="true">{tr("Approve recorded evidence")}</option>
          <option value="false">{tr("Reject")}</option>
        </select>
      </label>
      <button disabled={busy} className="ui-button self-start">
        {tr("Submit assigned review")}
      </button>

      {message ? <p role="alert">{message}</p> : null}
    </form>
  );
}

export function RagEvaluationPanel({
  cases,
  reports,
  gates,
  canAuthor,
  canReview,
  canPublish,
  onSaved,
}: {
  cases: RagCase[];
  reports: RagReport[];
  gates: RagGate[];
  canAuthor: boolean;
  canReview: boolean;
  canPublish: boolean;
  onSaved: () => void;
}) {
  const [query, setQuery] = useState(""),
    [track, setTrack] = useState("Academic"),
    [skill, setSkill] = useState("grammar.agreement"),
    [language, setLanguage] = useState("en"),
    [category, setCategory] = useState("ANSWERABLE"),
    [gold, setGold] = useState("");
  const [reviewer, setReviewer] = useState(""),
    [target, setTarget] = useState(""),
    [selected, setSelected] = useState<string[]>([]);
  const [thresholds, setThresholds] = useState({
    minRecall5: "",
    minGroundedness: "",
    minCitationValidity: "",
    minAbstentionRecall: "",
    maxP95Ms: "",
    reviewerId: "",
    ownerApprovalRef: "",
  });
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  async function send(path: string, body: unknown) {
    setBusy(true);
    setMessage("");
    try {
      await knowledgeCommand(path, body);
      onSaved();
      setMessage("Saved; independent review and release gates remain required.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to confirm operation.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="flex flex-col gap-lg">
      <h3 className="font-title text-title-lg">Evaluation cases and quality gates</h3>
      <p>
        Use independently labelled, non-private queries. Synthetic provider runs verify engineering
        only and cannot approve production activation.
      </p>
      {message ? <p role="status">{message}</p> : null}
      <DatasetManager
        author={canAuthor}
        publish={canPublish}
        review={canReview}
        select={setSelected}
        refresh={onSaved}
      />{" "}
      {canAuthor ? (
        <details>
          <summary>Add evaluation case for independent review</summary>
          <form
            className="flex flex-col gap-md mt-md"
            onSubmit={(event) => {
              event.preventDefault();
              send("/rag/cases", {
                queryText: query,
                track,
                skillId: skill,
                language,
                category,
                goldChunks: gold.split(/[\s,]+/).filter(Boolean),
                reviewerId: reviewer,
                targetIndex: target || null,
              });
            }}
          >
            <label>
              Synthetic / public evaluation query
              <textarea
                required
                maxLength={1000}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="ui-control block w-full min-w-0 max-w-full border border-border rounded p-sm"
              />
            </label>
            <div className="grid sm:grid-cols-2 gap-md">
              {(
                [
                  ["Skill ID", skill, setSkill],
                  ["Language", language, setLanguage],
                  ["Assigned independent reviewer", reviewer, setReviewer],
                  ["Optional target index ID", target, setTarget],
                  ["Gold chunk IDs (empty for unanswerable)", gold, setGold],
                ] as const
              ).map(([label, value, setter]) => (
                <label key={label}>
                  {label}
                  <input
                    required={!label.startsWith("Optional") && !label.startsWith("Gold")}
                    maxLength={label.startsWith("Gold") ? 760 : 255}
                    value={value}
                    onChange={(event) => setter(event.target.value)}
                    className="ui-control block w-full min-w-0 max-w-full border border-border rounded p-sm"
                  />
                </label>
              ))}
              <label>
                {tr("Track")}
                <select
                  value={track}
                  onChange={(event) => setTrack(event.target.value)}
                  className="ui-control block max-w-full border border-border rounded p-sm"
                >
                  <option>Academic</option>
                  <option>General Training</option>
                </select>
              </label>
              <label>
                {tr("Category")}
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="ui-control block max-w-full border border-border rounded p-sm"
                >
                  {[
                    "ANSWERABLE",
                    "UNANSWERABLE",
                    "INJECTION",
                    "REVOKED",
                    "WRONG_TRACK",
                    "BILINGUAL",
                  ].map((value) => (
                    <option key={value} value={value}>
                      {displayLabel(value)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button disabled={busy} className="ui-button self-start">
              {tr("Create pending case")}
            </button>
          </form>
        </details>
      ) : null}
      <div className="flex flex-col gap-md">
        {cases.map((item) => (
          <details key={item.id} className="ui-panel border border-border rounded p-md">
            <summary>
              {displayLabel(item.category)} · {item.skill_id} · <StatusBadge state={item.state} /> ·{" "}
              {item.query_text}
            </summary>
            <p className="text-body-sm break-all">
              {tr("Case")} {item.id} {tr("· reviewer")} {item.reviewer_id} {tr("· corpus")}{" "}
              {item.corpus_hash}
            </p>
            <p className="break-all">
              Gold: {item.gold_chunks.join(", ") || "No answerable evidence"}
            </p>
            {canPublish && item.state === "APPROVED" ? (
              <label>
                <input
                  type="checkbox"
                  checked={selected.includes(item.id)}
                  onChange={(event) =>
                    setSelected((ids) =>
                      event.target.checked ? [...ids, item.id] : ids.filter((id) => id !== item.id),
                    )
                  }
                />{" "}
                {tr("Include in report")}
              </label>
            ) : null}
            {canReview && item.state === "PENDING_REVIEW" ? (
              <ReviewAction
                path={`/rag/cases/${item.id}/review`}
                version={item.version}
                onSaved={onSaved}
              />
            ) : null}
          </details>
        ))}
      </div>
      {canPublish ? (
        <form
          className="ui-panel border border-border rounded p-md flex flex-col gap-sm"
          onSubmit={(event) => {
            event.preventDefault();
            send("/rag/reports", {
              caseIds: selected,
              reviewerId: reviewer,
              targetIndex: target || null,
            });
          }}
        >
          <h4>Compare exact baseline and hybrid candidate</h4>
          <p>{selected.length} selected reviewed cases; labels must match the target corpus.</p>
          <label>
            {tr("Assigned report reviewer")}
            <input
              required
              value={reviewer}
              maxLength={255}
              onChange={(event) => setReviewer(event.target.value)}
              className="ui-control block w-full min-w-0 max-w-full border border-border rounded p-sm"
            />
          </label>
          <label>
            {tr("Optional shadow index ID")}
            <input
              value={target}
              maxLength={36}
              onChange={(event) => setTarget(event.target.value)}
              className="ui-control block w-full min-w-0 max-w-full border border-border rounded p-sm"
            />
          </label>
          <button disabled={busy || selected.length === 0} className="ui-button self-start">
            {tr("Queue metered evaluation")}
          </button>
        </form>
      ) : null}
      {reports.map((report) => (
        <details key={report.id} className="ui-panel border border-border rounded p-md">
          <summary>
            {tr("Report")} {report.id} · <StatusBadge state={report.state} /> ·{" "}
            {displayLabel(report.provider_mode || "Pending")}
          </summary>
          <p>{report.error_code}</p>
          {report.metrics && (
            <p>
              {tr("Evidence ·")} {String(report.metrics.answerableCases ?? "Unknown")} answerable ·{" "}
              {String(report.metrics.noContextCases ?? "Unknown")} without context. Both groups are
              required for release.
            </p>
          )}
          <p className="break-all">
            {tr("Target")} {report.target_index || "Current corpus"} · {report.model}
          </p>
          {["COMPLETED", "APPROVED", "REJECTED"].includes(report.state) && (
            <Benchmark id={report.id} detail review={canReview && report.state === "COMPLETED"} />
          )}
          {canReview && report.state === "COMPLETED" ? (
            <ReviewAction
              path={`/rag/reports/${report.id}/review`}
              version={report.version}
              report
              onSaved={onSaved}
            />
          ) : null}
        </details>
      ))}
      {canPublish ? (
        <details>
          <summary>Propose owner-approved release thresholds</summary>
          <form
            className="flex flex-col gap-md mt-md"
            onSubmit={(event) => {
              event.preventDefault();
              send("/rag/gates", {
                ...thresholds,
                minRecall5: Number(thresholds.minRecall5),
                minGroundedness: Number(thresholds.minGroundedness),
                minCitationValidity: Number(thresholds.minCitationValidity),
                minAbstentionRecall: Number(thresholds.minAbstentionRecall),
                maxP95Ms: Number(thresholds.maxP95Ms),
              });
            }}
          >
            <p>
              Enter actual approved thresholds and the owner approval reference. No default policy
              is considered approved.
            </p>
            <div className="grid sm:grid-cols-2 gap-md">
              {(Object.keys(thresholds) as Array<keyof typeof thresholds>).map((key) => (
                <label key={key}>
                  {key}
                  <input
                    required
                    value={thresholds[key]}
                    type={key === "reviewerId" || key === "ownerApprovalRef" ? "text" : "number"}
                    min={key === "maxP95Ms" ? 1 : 0}
                    max={key === "maxP95Ms" ? 10000 : 1}
                    step={key === "maxP95Ms" ? 1 : "any"}
                    maxLength={1000}
                    onChange={(event) =>
                      setThresholds({ ...thresholds, [key]: event.target.value })
                    }
                    className="ui-control block w-full min-w-0 max-w-full border border-border rounded p-sm"
                  />
                </label>
              ))}
            </div>
            <button disabled={busy} className="ui-button self-start">
              Propose policy for independent review
            </button>
          </form>
        </details>
      ) : null}
      {gates.map((gate) => (
        <details key={gate.id} className="ui-panel border border-border rounded p-md">
          <summary>
            {tr("Threshold policy")} {gate.id} · <StatusBadge state={gate.state} />
          </summary>
          <p>{gate.approval_ref}</p>
          <pre className="text-body-sm overflow-auto">{JSON.stringify(gate.policy, null, 2)}</pre>
          {canPublish && gate.state === "PROPOSED" ? (
            <ReviewAction
              path={`/rag/gates/${gate.id}/review`}
              version={gate.version}
              onSaved={onSaved}
            />
          ) : null}
        </details>
      ))}
    </section>
  );
}
