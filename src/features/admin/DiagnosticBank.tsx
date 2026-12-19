import { tr } from "../../i18n";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "../../services/api";

import { useSessionSubject } from "../auth/AuthGate";
import type { Source } from "./ContentAdminView";

type Row = {
  skillId: string;
  label: string;
  diagnostics: number;
  transfers: number;
  shortest: number | null;
  levels: string[];
};
type Chunk = { id: string; title: string; section: string; text: string };
type Suggestion = {
  mode: string;
  metadata: { sourceId: string; skillId: string; track: string; reviewerId: string };
  proposal: {
    question: string;
    choices: string[];
    answer: number;
    explanation: string;
    sections: { quote: string }[];
  };
};
const blank = () => ({ prompt: "", choices: ["", ""], answer: 0, explanation: "" });
const field = "ui-control w-full";
const control = "ui-button ui-ghost";
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
export function DiagnosticBank({
  sources,
  canAuthor,
  refresh,
  revision,
}: {
  sources: Source[];
  canAuthor: boolean;
  refresh: () => void;
  revision: number;
}) {
  const [track, setTrack] = useState("Academic"),
    [rows, setRows] = useState<Row[]>([]),
    [error, setError] = useState(""),
    [open, setOpen] = useState(false),
    [editor, setEditor] = useState(0),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!open) return;
    const c = new AbortController();
    setError("");
    api<Row[]>("/admin/content/bank/coverage?" + new URLSearchParams({ track }), {
      signal: c.signal,
    })
      .then((data) => {
        if (!c.signal.aborted) setRows(data);
      })
      .catch((e) => {
        if (!c.signal.aborted) {
          setError("Could not refresh coverage. Previous counts may be outdated. " + e.message);
        }
      });
    return () => c.abort();
  }, [open, track, revision, retry]);
  return (
    <details className="ui-surface p-lg" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="font-semibold cursor-pointer">Diagnostic bank & skill coverage</summary>
      <div className="flex flex-col gap-md mt-lg">
        <div className="ui-actions">
          <label>
            {tr("Exam track")}{" "}
            <select
              className="ui-control"
              value={track}
              onChange={(e) => {
                if (
                  canAuthor &&
                  rows.length &&
                  !window.confirm("Switch tracks and discard any unsaved questions?")
                )
                  return;
                setRows([]);
                setTrack(e.target.value);
              }}
            >
              <option>Academic</option>
              <option>General Training</option>
            </select>
          </label>
          <button className={control} onClick={() => setRetry(retry + 1)}>
            {tr("Refresh coverage")}
          </button>
        </div>
        <p>
          Published checks with current display rights. A check covering several skills counts once
          for each skill.
        </p>
        {error && <p role="alert">{error}</p>}
        <div className="grid sm:grid-cols-3 gap-md">
          {rows.map((r) => (
            <article key={r.skillId} className="ui-panel rounded-lg p-md border border-border">
              <strong>{r.label}</strong>
              <p className={!r.diagnostics ? "text-amber-800" : "text-emerald-800"}>
                {r.diagnostics ? r.diagnostics + " diagnostic checks" : "Missing diagnostic"}
              </p>
              <p>{r.transfers} transfer checks</p>
              <small>
                {r.shortest && "Shortest diagnostic · " + r.shortest + " min"}{" "}
                {r.levels.join(" · ")}
              </small>
            </article>
          ))}
        </div>
        {canAuthor && rows.length > 0 && (
          <>
            <Editor
              key={track + editor}
              track={track}
              rows={rows}
              sources={sources}
              refresh={refresh}
            />
            <button
              className={control}
              onClick={() => {
                if (window.confirm("Clear this form and discard any unsaved questions?"))
                  setEditor(editor + 1);
              }}
            >
              {tr("Clear form")}
            </button>
          </>
        )}
      </div>
    </details>
  );
}

function Editor({
  track,
  rows,
  sources,
  refresh,
}: {
  track: string;
  rows: Row[];
  sources: Source[];
  refresh: () => void;
}) {
  const actor = useSessionSubject();
  const [skill, setSkill] = useState(rows[0].skillId),
    [sourceId, setSource] = useState(""),
    [reviewer, setReviewer] = useState(""),
    [title, setTitle] = useState(""),
    [objective, setObjective] = useState("");
  const [qs, setQs] = useState([blank()]),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [chunks, setChunks] = useState<Chunk[]>([]),
    [chunk, setChunk] = useState(""),
    [job, setJob] = useState(""),
    [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const keys = useRef(new Map<string, string>());
  const eligible = sources.filter(
    (s) =>
      s.rights_status === "VERIFIED" &&
      s.checked_at &&
      s.allowed_uses?.includes("DISPLAY") &&
      (!s.expires_at || Date.parse(s.expires_at) > Date.now()),
  );
  const meta = {
    title,
    objective,
    track,
    skillId: skill,
    language: "en",
    reviewerId: reviewer.trim(),
    sourceId,
  };
  const update = (index: number, value: Partial<ReturnType<typeof blank>>) =>
    setQs(qs.map((q, i) => (index === i ? { ...q, ...value } : q)));
  function resetEvidence() {
    setChunks([]);
    setChunk("");
    setSuggestion(null);
    setJob("");
    setMessage("");
  }
  async function perform(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      await action();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not confirm. Refresh before retrying.");
    } finally {
      setBusy(false);
    }
  }
  async function post(path: string, data: unknown) {
    const body = JSON.stringify(data);
    const key = keys.current.get(body) ?? crypto.randomUUID();
    keys.current.set(body, key);
    return api<{ id: string; state: string }>("/admin/content/" + path, {
      method: "POST",
      headers: { "Idempotency-Key": key },
      body,
    });
  }
  function validate() {
    if (
      !eligible.some((s) => s.id === sourceId) ||
      !title.trim() ||
      !objective.trim() ||
      !meta.reviewerId ||
      actor === meta.reviewerId
    )
      throw Error("Enter a title, objective, current source and independent reviewer.");
  }
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    void perform(async () => {
      validate();
      const prompts = new Set<string>();
      const questions = qs.map((q, i) => {
        const choices = q.choices.map((c) => c.trim());
        if (
          !norm(q.prompt) ||
          prompts.has(norm(q.prompt)) ||
          !q.explanation.trim() ||
          choices.some((c) => !c) ||
          new Set(choices.map(norm)).size !== choices.length ||
          !choices[q.answer]
        )
          throw Error(
            "Check question " +
              (i + 1) +
              ". Use distinct prompts and choices, a valid answer and an explanation.",
          );
        prompts.add(norm(q.prompt));
        return {
          ...q,
          choices,
          id: "q" + (i + 1),
          skillId: skill,
          patternKey: skill.split(".").pop(),
          critical: false,
        };
      });
      const result = await post("bank", {
        sourceId,
        title,
        objective,
        track,
        skillId: skill,
        reviewerId: meta.reviewerId,
        type: "DIAGNOSTIC",
        minutes: Number(data.get("minutes")),
        difficulty: data.get("difficulty"),
        coverageReviewRef: data.get("reference"),
        reviewAfterDays: 30,
        prerequisites: [],
        questions,
        ...(suggestion ? { generationId: job } : {}),
      });
      setMessage(
        "Draft saved · " + result.id + ". Submit it for independent review in the revision list.",
      );
      refresh();
    });
  }
  return (
    <form onSubmit={save}>
      <fieldset disabled={busy} className="flex flex-col min-w-0 gap-md">
        <legend className="font-title text-title-lg mb-md">{tr("New diagnostic")}</legend>
        <div className="grid sm:grid-cols-2 gap-md">
          <label>
            {tr("Skill")}
            <select
              className={field}
              value={skill}
              onChange={(e) => {
                setSkill(e.target.value);
                resetEvidence();
              }}
              disabled={!!suggestion}
            >
              {rows.map((r) => (
                <option key={r.skillId} value={r.skillId}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            {tr("Verified display source")}
            <select
              className={field}
              required
              value={sourceId}
              disabled={!!suggestion}
              onChange={(e) => {
                setSource(e.target.value);
                resetEvidence();
              }}
            >
              <option value="">{tr("Choose a source")}</option>
              {eligible.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            {tr("Topic or title")}
            <input
              className={field}
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
          <label>
            {tr("Independent reviewer ID")}
            <input
              className={field}
              required
              maxLength={255}
              readOnly={!!suggestion}
              value={reviewer}
              onChange={(e) => setReviewer(e.target.value)}
            />
          </label>
          <label>
            {tr("Difficulty")}
            <select className={field} name="difficulty" defaultValue="B1">
              {["A1", "A2", "B1", "B2", "C1", "C2"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            {tr("Time in minutes")}
            <input
              type="number"
              name="minutes"
              className={field}
              required
              min={1}
              max={60}
              defaultValue={5}
            />
          </label>
        </div>
        <label>
          {tr("Learning objective")}
          <input
            className={field}
            required
            maxLength={1000}
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
          />
        </label>
        <details className="ui-panel p-md rounded-lg">
          <summary className="cursor-pointer font-semibold">
            Draft a question from reviewed knowledge
          </summary>
          <p>
            Choose one published passage with generation rights. Generation may incur a provider
            charge. Check the result before saving.
          </p>
          <div className="ui-actions">
            <button
              className={control}
              type="button"
              disabled={!sourceId || !!suggestion}
              onClick={() =>
                perform(async () => {
                  const items = await api<Chunk[]>(
                    "/admin/content/bank/evidence?" +
                      new URLSearchParams({ sourceId, track, skill }),
                  );
                  setChunks(items);
                  setChunk("");
                  if (!items.length)
                    setMessage("No eligible indexed passage for this source and skill.");
                })
              }
            >
              {tr("Find passages")}
            </button>
            {chunks.length > 0 && (
              <select
                className={field}
                aria-label={tr("Supporting passage")}
                value={chunk}
                onChange={(e) => setChunk(e.target.value)}
              >
                <option value="">{tr("Choose a passage")}</option>
                {chunks.map((c, i) => (
                  <option value={c.id} key={c.id}>
                    {i + 1}. {c.title} · {c.section}
                  </option>
                ))}
              </select>
            )}
          </div>
          <p className="break-words">{chunks.find((c) => c.id === chunk)?.text}</p>
          <button
            type="button"
            className={control}
            disabled={!chunk || !!suggestion}
            onClick={() =>
              perform(async () => {
                validate();
                if (
                  !window.confirm(
                    "Generate one private question from this passage? Provider charges may apply.",
                  )
                )
                  return;
                const r = await post("knowledge/generations", {
                  metadata: meta,
                  chunkIds: [chunk],
                  diagnostic: true,
                });
                setJob(r.id);
                setMessage("Request saved. Load the suggestion when the job completes.");
              })
            }
          >
            {tr("Generate suggestion")}
          </button>
          <label>
            {tr("Generation job ID")}
            <input
              className={field}
              value={job}
              readOnly={!!suggestion}
              onChange={(e) => setJob(e.target.value.trim())}
            />
          </label>
          <button
            className={control}
            type="button"
            disabled={!job || !!suggestion || qs.length >= 30}
            onClick={() =>
              perform(async () => {
                const result = await api<Suggestion>(
                  "/admin/content/bank/proposals/" + encodeURIComponent(job),
                );
                const m = result.metadata;
                if (
                  m.track !== track ||
                  m.skillId !== skill ||
                  m.sourceId !== sourceId ||
                  m.reviewerId !== meta.reviewerId
                )
                  throw Error("Select the original track, skill, source and reviewer first.");
                if (result.mode !== "OPENAI")
                  throw Error("Simulated output cannot be used for assessment.");
                const p = result.proposal;
                setSuggestion(result);
                setQs([
                  ...qs.filter((q) => q.prompt || q.explanation || q.choices.some(Boolean)),
                  {
                    prompt: p.question,
                    choices: p.choices,
                    answer: p.answer,
                    explanation: p.explanation,
                  },
                ]);
              })
            }
          >
            {tr("Load suggestion")}
          </button>
          {suggestion && (
            <blockquote className="p-md break-words">
              {suggestion.proposal.sections.map((s) => s.quote).join(" · ")}
            </blockquote>
          )}
        </details>
        {qs.map((q, i) => (
          <fieldset
            key={i}
            className="ui-panel border border-border p-md rounded-lg min-w-0 flex flex-col gap-sm"
          >
            <legend className="font-semibold">
              {tr("Question")} {i + 1}
            </legend>
            <label>
              {tr("Prompt")}
              <textarea
                required
                className={field}
                maxLength={4000}
                value={q.prompt}
                onChange={(e) => update(i, { prompt: e.target.value })}
              />
            </label>
            <p>{tr("Mark the correct answer.")}</p>
            {q.choices.map((choice, j) => (
              <div key={j} className="flex items-center gap-sm">
                <input
                  type="radio"
                  name={"answer" + i}
                  aria-label={"Answer " + (j + 1)}
                  checked={q.answer === j}
                  onChange={() => update(i, { answer: j })}
                />
                <input
                  className={field}
                  required
                  aria-label={"Choice " + (j + 1)}
                  maxLength={1000}
                  value={choice}
                  onChange={(e) =>
                    update(i, { choices: q.choices.map((c, k) => (k === j ? e.target.value : c)) })
                  }
                />
              </div>
            ))}
            <div className="ui-actions">
              <button
                type="button"
                className={control}
                disabled={q.choices.length >= 6}
                onClick={() => update(i, { choices: [...q.choices, ""] })}
              >
                {tr("Add choice")}
              </button>
              <button
                type="button"
                className={control}
                disabled={q.choices.length <= 2}
                onClick={() =>
                  update(i, {
                    choices: q.choices.slice(0, -1),
                    answer: Math.min(q.answer, q.choices.length - 2),
                  })
                }
              >
                {tr("Remove last choice")}
              </button>
            </div>
            <label>
              {tr("Answer explanation")}
              <textarea
                className={field}
                required
                maxLength={2000}
                value={q.explanation}
                onChange={(e) => update(i, { explanation: e.target.value })}
              />
            </label>
            {qs.length > 1 && (
              <button
                type="button"
                className={control}
                onClick={() => setQs(qs.filter((_, j) => i !== j))}
              >
                {tr("Remove question")}
              </button>
            )}
          </fieldset>
        ))}
        <button
          className={control}
          type="button"
          disabled={qs.length >= 30}
          onClick={() => setQs([...qs, blank()])}
        >
          {tr("Add question")}
        </button>
        <label>
          {tr("Coverage review reference")}
          <input className={field} required maxLength={1000} name="reference" />
        </label>
        <p>Review interval · 30 days. Saving creates a draft only.</p>
        <button className="ui-button" disabled={!eligible.length}>
          {tr("Save diagnostic draft")}
        </button>
        {!eligible.length && <p>Verify display rights for a source before saving a diagnostic.</p>}
        <p role="status" className="break-words">
          {message}
        </p>
      </fieldset>
    </form>
  );
}
