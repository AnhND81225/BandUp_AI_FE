import { useEffect, useState } from "react";
import { commandKey } from "../../services/ai";
import { recoverySet } from "../../services/recoveryStorage";
import {
  privacyRequests,
  privacyRequest,
  requestPrivacy,
  privacyAction,
  downloadLearningData,
  type PrivacyRequest,
} from "../../services/operations";
import { useSessionSubject } from "../auth/AuthGate";
export function reauthenticatePrivacy() {
  recoverySet("bandup_return_hash", window.location.hash, "session");
  window.location.assign("/oauth2/authorization/bandup?action=privacy");
}
export function PrivacyPanel() {
  const subject = useSessionSubject();
  const [rows, setRows] = useState<PrivacyRequest[]>([]),
    [kind, setKind] = useState<PrivacyRequest["kind"]>("EXPORT"),
    [confirmation, setConfirmation] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    privacyRequests(false, abort.signal)
      .then((r) => {
        if (!abort.signal.aborted) setRows(r);
      })
      .catch((e) => {
        if (!abort.signal.aborted) setError(e.message);
      });
    return () => abort.abort();
  }, [refresh]);
  const exact = kind === "DELETE" ? "DELETE MY ACCOUNT" : "EXPORT MY DATA";
  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await work();
      setRefresh((n) => n + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Check the saved request before retrying.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="bg-surface border border-border rounded-lg p-xl flex flex-col gap-md">
      <h2 className="font-title text-title-lg">Your account data</h2>
      <p>
        Export your owned learning records or request controlled account deletion. Deletion requires
        a security review and identity disablement. Shared licensed provenance, audit, provider
        records and retained copies need separate review. No automatic deletion by age is enabled.
      </p>
      <button disabled={busy} onClick={reauthenticatePrivacy}>
        Verify identity again
      </button>
      <fieldset disabled={busy} className="flex flex-col gap-sm">
        <label>
          Data request
          <select
            className="border border-border rounded p-sm"
            value={kind}
            onChange={(e) => {
              setKind(e.target.value as PrivacyRequest["kind"]);
              setConfirmation("");
            }}
          >
            <option value="EXPORT">Export learning data</option>
            <option value="DELETE">Request account deletion</option>
          </select>
        </label>
        <label>
          Type {exact}
          <input
            className="border border-border rounded p-sm w-full"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            maxLength={40}
            autoComplete="off"
          />
        </label>
        <button
          disabled={confirmation !== exact}
          onClick={() =>
            run(async () => {
              const result = await requestPrivacy(
                kind,
                confirmation,
                commandKey(
                  `bandup_privacy:${encodeURIComponent(subject)}:${kind}`,
                  JSON.stringify([kind, confirmation, rows[0]?.id]),
                ),
              );
              setConfirmation("");
              setNotice(`Saved request ${result.id}: ${result.state}.`);
            })
          }
        >
          Submit data request
        </button>
      </fieldset>
      {error ? <p role="alert">{error}</p> : null}
      {notice ? <p role="status">{notice}</p> : null}
      <button
        disabled={busy}
        onClick={() => {
          setError("");
          setRefresh((n) => n + 1);
        }}
      >
        Refresh data requests
      </button>
      {rows.map((row) => (
        <article key={row.id} className="border border-border rounded p-md flex flex-col gap-sm">
          <p className="break-all">
            {row.kind} · {row.state} · {row.id}
          </p>
          {row.errorCode ? <p>{row.errorCode}</p> : null}
          <button
            disabled={busy}
            onClick={() =>
              run(async () => {
                const detail = await privacyRequest(row.id);
                setRows((current) => current.map((r) => (r.id === row.id ? detail : r)));
                setNotice(
                  detail.steps?.map((s) => `${s.service}: ${s.state}`).join(" · ") ||
                    `Saved state: ${detail.state}`,
                );
              })
            }
          >
            Check request details
          </button>
          {row.kind === "EXPORT" && ["REQUESTED", "COMPLETED"].includes(row.state) ? (
            <button
              disabled={busy}
              onClick={() =>
                run(async () => {
                  const blob = await downloadLearningData(row.id),
                    url = URL.createObjectURL(blob),
                    link = document.createElement("a");
                  link.href = url;
                  link.download = `bandup-learning-data-${row.id}.jsonl`;
                  link.click();
                  setTimeout(() => URL.revokeObjectURL(url), 1000);
                  setNotice(
                    "Complete export verified and handed to your browser. Keep the downloaded personal data secure.",
                  );
                })
              }
            >
              Download complete export
            </button>
          ) : null}
          {["REQUESTED", "APPROVED"].includes(row.state) ? (
            <button
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await privacyAction(
                    row,
                    "cancel",
                    "",
                    commandKey(
                      `bandup_privacy_cancel:${encodeURIComponent(subject)}:${row.id}`,
                      String(row.version),
                    ),
                  );
                  setNotice("Cancellation saved.");
                })
              }
            >
              Cancel request before processing
            </button>
          ) : null}
        </article>
      ))}
    </section>
  );
}
