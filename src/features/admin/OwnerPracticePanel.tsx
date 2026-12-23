import { tr } from "../../i18n";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import { Download } from "lucide-react";
import { StatusBadge, displayLabel } from "../../components/common/StatusBadge";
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
  const [previews, setPreviews] = useState<OwnerDraft[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [results, setResults] = useState<
    { id: string; title: string; status: string; detail?: string }[]
  >([]);
  const [reviewed, setReviewed] = useState(false),
    [permitted, setPermitted] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const readRevision = useRef(0);
  const owned = rows.filter((row) => row.approval_policy === "OWNER_APPROVAL");
  const drafts = owned.filter((row) => row.state === "DRAFT" && row.item_id);
  const selectedRows = drafts.filter((row) => selected.includes(row.id));

  function select(ids: string[]) {
    setSelected(ids);
    setPreviews([]);
    setReviewed(false);
    setPermitted(false);
  }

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

  async function inspect(chosen: Row[]) {
    if (busy || !chosen.length || chosen.length > 20) return;
    setBusy(true);
    setMessage("");
    setPreviews([]);
    setResults([]);
    setReviewed(false);
    setPermitted(false);
    try {
      const saved: OwnerDraft[] = [];
      for (const row of chosen) {
        if (!row.item_id) throw new Error("Refresh the saved drafts before opening this practice.");
        const draft = await readOwnerDraft(row.item_id, row.id);
        if (chosen.length > 1 && draft.state !== "DRAFT")
          throw new Error(
            "A selected practice has changed. Refresh and select the remaining drafts.",
          );
        saved.push(draft);
      }
      setPreviews(saved);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load this practice.");
      onSaved();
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
    if (
      !previews.length ||
      previews.some((draft) => draft.state !== "DRAFT") ||
      !reviewed ||
      !permitted ||
      busy
    )
      return;
    setBusy(true);
    setMessage("");
    const outcomes: typeof results = [];
    try {
      // Send sequentially and stop on uncertainty; each version keeps its existing server checks.
      for (const draft of previews) {
        try {
          await publishOwnerPractice(draft);
          outcomes.push({ id: draft.id, title: draft.title, status: "Published" });
        } catch (error) {
          outcomes.push({
            id: draft.id,
            title: draft.title,
            status: "Not confirmed",
            detail: error instanceof Error ? error.message : "Inspect saved state before retrying.",
          });
          break;
        }
      }
      for (const draft of previews.slice(outcomes.length))
        outcomes.push({ id: draft.id, title: draft.title, status: "Not attempted" });
      setResults(outcomes);
      const confirmed = outcomes.filter((outcome) => outcome.status === "Published").length;
      setMessage(
        confirmed === previews.length
          ? previews.length === 1
            ? "Owner-confirmed practice published. It is now available in Learning Hub."
            : `${confirmed} practices published. They are now available in Learning Hub.`
          : `${confirmed} of ${previews.length} publications confirmed. Stopped; inspect saved state before another attempt.`,
      );
      setPreviews([]);
      setSelected([]);
      setReviewed(false);
      setPermitted(false);
      onSaved();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      aria-labelledby="owner-practice-title"
      className="ui-panel border border-border rounded p-lg flex flex-col gap-md"
    >
      <div className="ui-section-head">
        <h3 id="owner-practice-title" className="font-title text-title-lg">
          {tr("Writing practice")}
        </h3>
        <a className="ui-button self-start" href="/practice/writing-starter-v1.json" download>
          <Download size={16} aria-hidden /> Download starter pack (10 prompts)
        </a>
      </div>
      <p>
        Import a practice pack, preview each prompt and confirm publication yourself. No second
        account is required.
      </p>
      <label htmlFor="owner-practice-file">{tr("Writing practice pack")}</label>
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
        <section aria-label={tr("Practice pack preview")} className="flex flex-col gap-md">
          <p>
            {pack.title} · {pack.tasks.length} {tr("prompts")}
          </p>
          {pack.tasks.map((task, index) => (
            <details key={index} className="border border-border rounded p-md">
              <summary>
                {task.title} · {displayLabel(task.type)}
              </summary>
              <p>
                {task.minutes} {tr("minutes · at least")} {task.minWords} {tr("words ·")}{" "}
                {task.track}
              </p>
              <p className="whitespace-pre-wrap break-words">{task.prompt}</p>
            </details>
          ))}
          <ActionPillButton
            className="self-start"
            disabled={busy}
            onClick={() => void importDrafts()}
          >
            {tr("Import practice drafts")}
          </ActionPillButton>
        </section>
      ) : null}
      {message ? (
        <p role="status" className="break-words">
          {message}
        </p>
      ) : null}
      {busy ? <p role="status">{tr("Checking saved practice…")}</p> : null}
      {results.length ? (
        <ul aria-label={tr("Publication results")} className="flex flex-col gap-sm">
          {results.map((result) => (
            <li key={result.id}>
              {result.title} · <StatusBadge state={result.status} />
              {result.detail ? ` · ${result.detail}` : ""}
            </li>
          ))}
        </ul>
      ) : null}
      {drafts.length ? (
        <div className="ui-actions admin-selection" aria-label={tr("Practice selection")}>
          <label className="owner-practice-confirmation">
            <input
              type="checkbox"
              disabled={busy}
              checked={drafts.slice(0, 20).every((row) => selected.includes(row.id))}
              onChange={(event) =>
                select(event.target.checked ? drafts.slice(0, 20).map((row) => row.id) : [])
              }
            />
            {drafts.length > 20 ? "Select first 20 drafts" : "Select all drafts"}
          </label>
          <span>{selectedRows.length} selected · up to 20 per publication</span>
          <button
            className="ui-button"
            disabled={busy || !selectedRows.length}
            onClick={() => select([])}
          >
            {tr("Clear selection")}
          </button>
          <ActionPillButton
            disabled={busy || !selectedRows.length}
            onClick={() => void inspect(selectedRows)}
          >
            {tr("Review selected (")}
            {selectedRows.length})
          </ActionPillButton>
        </div>
      ) : null}
      <ul aria-label={tr("Owner practice drafts")} className="admin-drafts">
        {owned.map((row) => (
          <li
            key={row.id}
            id={"revision-" + row.id}
            tabIndex={-1}
            className="content-target flex flex-wrap justify-between items-center gap-md border-t border-border pt-md"
          >
            <label className="owner-practice-confirmation">
              <input
                type="checkbox"
                aria-label={`Select ${row.title}`}
                checked={row.state === "DRAFT" && selected.includes(row.id)}
                disabled={
                  busy ||
                  row.state !== "DRAFT" ||
                  !row.item_id ||
                  (!selected.includes(row.id) && selectedRows.length >= 20)
                }
                onChange={(event) =>
                  select(
                    event.target.checked
                      ? [...selected, row.id]
                      : selected.filter((id) => id !== row.id),
                  )
                }
              />
              <span>
                {row.title} · <StatusBadge state={row.state} />
              </span>
            </label>
            <button className="ui-button" disabled={busy} onClick={() => void inspect([row])}>
              {tr("Preview")} {row.title}
            </button>
          </li>
        ))}
      </ul>
      {owned.length === 0 ? <p>No owner practice drafts saved yet.</p> : null}
      {previews.length ? (
        <section
          aria-label={tr("Owner practice preview")}
          className="ui-panel border border-border rounded p-lg flex flex-col gap-md"
        >
          {previews.map((draft) => (
            <article key={draft.id} className="flex flex-col gap-sm">
              <h4 className="font-title">{draft.title}</h4>
              <p>
                {displayLabel(draft.type)} · {draft.body.minutes} {tr("minutes · at least")}{" "}
                {draft.body.minWords} {tr("words")}
              </p>
              <p className="whitespace-pre-wrap break-words">{draft.body.prompt}</p>
            </article>
          ))}
          <p className="text-body-sm">
            Owner-confirmed practice. Independent review and IELTS grading calibration are separate.
          </p>
          {previews.every((draft) => draft.state === "DRAFT") ? (
            <>
              <label className="owner-practice-confirmation">
                <input
                  type="checkbox"
                  checked={reviewed}
                  disabled={busy}
                  onChange={(event) => setReviewed(event.target.checked)}
                />{" "}
                {previews.length === 1
                  ? "I have reviewed this prompt and its task requirements."
                  : "I have reviewed every displayed prompt and its task requirements."}
              </label>
              <label className="owner-practice-confirmation">
                <input
                  type="checkbox"
                  checked={permitted}
                  disabled={busy}
                  onChange={(event) => setPermitted(event.target.checked)}
                />{" "}
                {previews.length === 1
                  ? "I confirm BandUp may display this content for practice."
                  : "I confirm BandUp may display all of these prompts for practice."}
              </label>
              <ActionPillButton
                className="self-start"
                disabled={busy || !reviewed || !permitted}
                onClick={() => void publish()}
              >
                {previews.length === 1
                  ? "Confirm and publish practice"
                  : `Confirm and publish ${previews.length} practices`}
              </ActionPillButton>
            </>
          ) : (
            <p>
              {previews[0].state === "PUBLISHED"
                ? "Available in Learning Hub."
                : "This practice has been retired."}
            </p>
          )}
          <button className="ui-button self-start" disabled={busy} onClick={() => setPreviews([])}>
            {tr("Close practice preview")}
          </button>
        </section>
      ) : null}
    </section>
  );
}
