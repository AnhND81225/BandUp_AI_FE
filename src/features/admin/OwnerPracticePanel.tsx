import { useRef, useState } from "react";
import {
  importOwnerPractice,
  parsePracticePack,
  publishOwnerPractice,
  readOwnerDraft,
  type OwnerDraft,
  type PracticeImport,
} from "../../services/ownerPractice";

interface Row {
  id: string;
  item_id?: string;
  title: string;
  state: string;
  approval_policy?: string;
}

export function OwnerPracticePanel({ rows, onSaved }: { rows: Row[]; onSaved: () => void }) {
  const [pack, setPack] = useState<PracticeImport | null>(null);
  const [preview, setPreview] = useState<OwnerDraft | null>(null);
  const [reviewed, setReviewed] = useState(false),
    [permitted, setPermitted] = useState(false);
  const [reason, setReason] = useState(""),
    [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const readRevision = useRef(0);
  const owned = rows.filter((row) => row.approval_policy === "OWNER_APPROVAL");

  async function choose(file?: File) {
    const revision = ++readRevision.current;
    setPack(null);
    setMessage("");
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".json") || file.size > 1024 * 1024) {
      setMessage("Choose a Writing practice JSON file up to 1 MB.");
      return;
    }
    try {
      const value = parsePracticePack(JSON.parse(await file.text()));
      if (readRevision.current === revision) setPack(value);
    } catch (error) {
      if (readRevision.current === revision)
        setMessage(error instanceof Error ? error.message : "Unable to read this practice file.");
    }
  }

  async function inspect(row: Row) {
    setBusy(true);
    setMessage("");
    setPreview(null);
    setReason("");
    setReviewed(false);
    setPermitted(false);
    try {
      if (!row.item_id) throw new Error("Refresh the saved drafts before opening this practice.");
      setPreview(await readOwnerDraft(row.item_id, row.id));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load this practice.");
    } finally {
      setBusy(false);
    }
  }

  async function importDrafts() {
    if (!pack || busy) return;
    setBusy(true);
    setMessage("");
    try {
      await importOwnerPractice(pack);
      setPack(null);
      setMessage("Practice drafts saved. Preview each draft before confirming publication.");
      onSaved();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Import was not confirmed. Refresh saved state before retrying.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function publish() {
    if (!preview || !reviewed || !permitted || reason.trim().length < 10 || busy) return;
    setBusy(true);
    setMessage("");
    try {
      await publishOwnerPractice(preview, reason.trim());
      setPreview(null);
      setMessage("Owner-confirmed practice published. It is now available in Learning Hub.");
      onSaved();
    } catch (error) {
      setPreview(null);
      setMessage(
        error instanceof Error
          ? error.message
          : "Publication was not confirmed. Refresh and reopen the saved draft before retrying.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-labelledby="owner-practice-title"
      className="ui-panel border border-border rounded p-lg flex flex-col gap-md"
    >
      <h3 id="owner-practice-title" className="font-title text-title-lg">
        Writing practice
      </h3>
      <a
        className="ui-button underline self-start"
        href="/practice/writing-starter-v1.json"
        download
      >
        Download starter pack (10 prompts)
      </a>
      <p>
        Import a practice pack, preview each prompt and confirm publication yourself. No second
        account is required.
      </p>
      <label htmlFor="owner-practice-file">Writing practice pack</label>
      <input
        id="owner-practice-file"
        aria-describedby="owner-practice-file-help"
        type="file"
        accept=".json"
        disabled={busy}
        onChange={(event) => void choose(event.target.files?.[0])}
      />
      <p id="owner-practice-file-help" className="text-body-sm">
        Version 1 JSON · up to 1 MB and 20 prompts. Only Writing prompts are imported.
      </p>
      {pack ? (
        <section aria-label="Practice pack preview" className="flex flex-col gap-md">
          <p>
            {pack.title} · {pack.tasks.length} prompts
          </p>
          {pack.tasks.map((task, index) => (
            <details key={index} className="border border-border rounded p-md">
              <summary>
                {task.title} · {task.type.replaceAll("_", " ")}
              </summary>
              <p>
                {task.minutes} minutes · at least {task.minWords} words · {task.track}
              </p>
              <p className="whitespace-pre-wrap break-words">{task.prompt}</p>
            </details>
          ))}
          <button
            className="ui-button self-start"
            disabled={busy}
            onClick={() => void importDrafts()}
          >
            Import practice drafts
          </button>
        </section>
      ) : null}
      {message ? (
        <p role="status" className="break-words">
          {message}
        </p>
      ) : null}
      {busy ? <p role="status">Checking saved practice…</p> : null}
      <ul aria-label="Owner practice drafts" className="flex flex-col gap-sm">
        {owned.map((row) => (
          <li
            key={row.id}
            className="flex flex-wrap justify-between items-center gap-md border-t border-border pt-md"
          >
            <span>
              {row.title} · {row.state}
            </span>
            <button className="ui-button" disabled={busy} onClick={() => void inspect(row)}>
              Preview {row.title}
            </button>
          </li>
        ))}
      </ul>
      {owned.length === 0 ? <p>No owner practice drafts saved yet.</p> : null}
      {preview ? (
        <section
          aria-label="Owner practice preview"
          className="ui-panel border border-border rounded p-lg flex flex-col gap-md"
        >
          <h4 className="font-title">{preview.title}</h4>
          <p>
            {preview.type.replaceAll("_", " ")} · {preview.body.minutes} minutes · at least{" "}
            {preview.body.minWords} words
          </p>
          <p className="whitespace-pre-wrap break-words">{preview.body.prompt}</p>
          <p className="text-body-sm">
            Owner-confirmed practice. Independent review and IELTS grading calibration are separate.
          </p>
          {preview.state === "DRAFT" ? (
            <>
              <label className="owner-practice-confirmation">
                <input
                  type="checkbox"
                  checked={reviewed}
                  disabled={busy}
                  onChange={(event) => setReviewed(event.target.checked)}
                />{" "}
                I have reviewed this prompt and its task requirements.
              </label>
              <label className="owner-practice-confirmation">
                <input
                  type="checkbox"
                  checked={permitted}
                  disabled={busy}
                  onChange={(event) => setPermitted(event.target.checked)}
                />{" "}
                I confirm BandUp may display this content for practice.
              </label>
              <label className="flex flex-col gap-xs">
                Publication reason
                <textarea
                  className="ui-control border border-border rounded p-sm"
                  minLength={10}
                  maxLength={2000}
                  value={reason}
                  disabled={busy}
                  onChange={(event) => setReason(event.target.value)}
                />
              </label>
              <button
                className="ui-button self-start"
                disabled={busy || !reviewed || !permitted || reason.trim().length < 10}
                onClick={() => void publish()}
              >
                Confirm and publish practice
              </button>
            </>
          ) : (
            <p>
              {preview.state === "PUBLISHED"
                ? "Available in Learning Hub."
                : "This practice has been retired."}
            </p>
          )}
          <button className="ui-button self-start" disabled={busy} onClick={() => setPreview(null)}>
            Close practice preview
          </button>
        </section>
      ) : null}
    </section>
  );
}
