import { tr } from "../../i18n";
import { useRef, useState, type FormEvent } from "react";
import { api } from "../../services/api";
import { useSessionSubject } from "../auth/AuthGate";
import type { Source } from "./ContentAdminView";
import { ReadingDraft, type BankTemplate } from "./ReadingDraft";

type Writing = {
  type: "WRITING_TASK_1" | "WRITING_TASK_2";
  title: string;
  track: string;
  objective: string;
  prompt: string;
  minutes: number;
  minWords: number;
  skillId: string;
  difficulty: string;
  language: string;
};
type Template = { theme: string; activity: string; draft: BankTemplate | Writing };
type Actions = { sources: Source[]; saved: () => void; cancel: () => void };

export function SkillBankTemplates({
  sources,
  refresh,
}: {
  sources: Source[];
  refresh: () => void;
}) {
  const [rows, setRows] = useState<Template[]>([]);
  const [theme, setTheme] = useState("");
  const [selected, select] = useState<Template>();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  async function load() {
    if (loading || rows.length) return;
    setLoading(true);
    setMessage("");
    try {
      const data = await api<Template[]>("/admin/content/bank/templates");
      if (!data.length) throw new Error("No templates are available.");
      setRows(data);
      setTheme(data[0].theme);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Unable to load templates.");
    } finally {
      setLoading(false);
    }
  }
  const actions = {
    sources: sources.filter(
      (s) =>
        s.rights_status === "VERIFIED" &&
        s.checked_at &&
        s.allowed_uses?.includes("DISPLAY") &&
        (!s.expires_at || Date.parse(s.expires_at) > Date.now()),
    ),
    cancel: () => select(undefined),
    saved: () => {
      select(undefined);
      setMessage("Draft saved. Submit it for review from the content list.");
      refresh();
    },
  };
  return (
    <details
      className="ui-panel reading-bank"
      onToggle={(e) => {
        if (e.currentTarget.open) void load();
      }}
    >
      <summary className="cursor-pointer font-semibold">Four-skill practice templates</summary>
      <div className="bank-stack">
        {message && <p role="status">{message}</p>}
        {loading ? (
          <p>{tr("Loading templates…")}</p>
        ) : !rows.length ? (
          <button className="ui-button" onClick={load}>
            {tr("Retry")}
          </button>
        ) : (
          <>
            <label>
              {tr("Topic and track")}
              <select
                value={theme}
                disabled={!!selected}
                onChange={(e) => {
                  setTheme(e.target.value);
                  setMessage("");
                }}
              >
                {[...new Set(rows.map((r) => r.theme))].map((t) => (
                  <option key={t} value={t}>
                    {t} · {rows.find((r) => r.theme === t)?.draft.track}
                  </option>
                ))}
              </select>
            </label>
            {!actions.sources.length && (
              <p>
                To save a draft, register a source with verified display rights covering this
                material.
              </p>
            )}
            {!selected ? (
              <>
                <p>
                  Choose one activity to edit. Each draft needs independent review before
                  publication.
                </p>
                <div className="flex flex-wrap gap-sm">
                  {rows
                    .filter((r) => r.theme === theme)
                    .map((r) => (
                      <button
                        type="button"
                        className="ui-button"
                        key={r.activity}
                        onClick={() => {
                          select(r);
                          setMessage("");
                        }}
                      >
                        {r.activity}
                      </button>
                    ))}
                </div>
              </>
            ) : (
              <>
                <h3>{selected.activity}</h3>
                {selected.activity === "Discussion" && (
                  <p>
                    Save this as a second Task 2 prompt for the Speaking discussion in a four-skill
                    exam. Choose a different prompt for Writing.
                  </p>
                )}
                {selected.draft.type === "LISTENING" && (
                  <p>Supply a recording and adjust the sample timings to match it.</p>
                )}
                {"questions" in selected.draft ? (
                  <ReadingDraft
                    {...actions}
                    template={selected.draft}
                    listening={selected.draft.type === "LISTENING"}
                  />
                ) : (
                  <WritingDraft {...actions} draft={selected.draft} />
                )}
              </>
            )}
          </>
        )}
      </div>
    </details>
  );
}

function WritingDraft({ draft, sources, cancel, saved }: Actions & { draft: Writing }) {
  const subject = useSessionSubject();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const last = useRef({ body: "", key: "" });
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    const field = (name: string) => String(data.get(name) ?? "").trim();
    const reviewerId = field("reviewer");
    if (reviewerId === subject) return setError("Assign a different reviewer.");
    const edits = {
      reviewerId,
      sourceId: field("source"),
      title: field("title"),
      prompt: field("prompt"),
      objective: field("objective"),
    };
    if (Object.values(edits).some((v) => !v)) return setError("Complete all fields.");
    const body = JSON.stringify({ ...draft, ...edits });
    if (last.current.body !== body) last.current = { body, key: crypto.randomUUID() };
    setBusy(true);
    setError("");
    try {
      const result = await api<{ state: string; versionId: string }>("/admin/content/items", {
        method: "POST",
        headers: { "Idempotency-Key": last.current.key },
        body,
      });
      if (result.state !== "DRAFT" || !result.versionId)
        throw new Error("Refresh the list to verify the saved draft.");
      saved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save draft.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={save}>
      <fieldset disabled={busy} className="bank-grid">
        <p className="bank-wide">
          {draft.track} · {draft.minutes} {tr("minutes ·")} {draft.minWords} {tr("words minimum")}
        </p>
        <label>
          {tr("Source")}
          <select name="source" required defaultValue="">
            <option value="">{tr("Choose a source")}</option>
            {sources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tr("Independent reviewer ID")}
          <input name="reviewer" required maxLength={255} />
        </label>
        <label>
          {tr("Title")}
          <input name="title" required defaultValue={draft.title} maxLength={200} />
        </label>
        <label>
          {tr("Learning objective")}
          <input name="objective" required defaultValue={draft.objective} maxLength={1000} />
        </label>
        <label className="bank-wide">
          {tr("Prompt")}
          <textarea rows={6} required name="prompt" defaultValue={draft.prompt} />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="ui-button" disabled={!sources.length} type="submit">
          {busy ? tr("Saving…") : "Save Writing draft"}
        </button>
        <button className="ui-button" type="button" onClick={cancel}>
          {tr("Discard edits")}
        </button>
      </fieldset>
    </form>
  );
}
