import { StatusBadge, displayLabel } from "../../components/common/StatusBadge";
import { useEffect, useState } from "react";
import { SettingsSurface, SettingsArrow } from "./SettingsSurface";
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
    <SettingsSurface>
      <div className="settings-section-heading">
        <span className="settings-step" aria-hidden="true">
          04
        </span>
        <div>
          <h2>Your account data</h2>
          <p>Your records, under your control.</p>
        </div>
      </div>
      <div className="settings-privacy-layout">
        <div className="settings-privacy-copy">
          <p className="settings-muted">
            Export your learning records or request account deletion. Before submitting, verify your
            identity again and type the confirmation shown.
          </p>
          <button
            type="button"
            className="settings-button settings-button-quiet"
            disabled={busy}
            onClick={reauthenticatePrivacy}
          >
            Verify identity again <SettingsArrow />
          </button>
          <details className="settings-import mt-5">
            <summary>What happens to my data?</summary>
            <p className="settings-muted">
              Deletion requires a security review and identity disablement. Shared licensed
              provenance, audit, provider records and retained copies need separate review. No
              automatic deletion by age is enabled.
            </p>
          </details>
        </div>
        <fieldset
          disabled={busy}
          className="settings-privacy-form"
          aria-label="Data request"
          aria-busy={busy}
        >
          <label className="settings-field">
            <span>Data request</span>
            <select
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
          <label className="settings-field">
            <span>Type {exact}</span>
            <input
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              maxLength={40}
              autoComplete="off"
            />
          </label>
          {kind === "DELETE" ? (
            <p className="settings-danger-note">
              Deletion is reviewed before processing. You can cancel while the request is still
              eligible.
            </p>
          ) : null}
          <div className="settings-actions">
            <button
              type="button"
              className={`settings-button ${kind === "DELETE" ? "settings-button-danger" : "settings-button-primary"}`}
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
                  setNotice(`Saved request ${result.id}: ${displayLabel(result.state)}.`);
                })
              }
            >
              Submit data request <SettingsArrow />
            </button>
          </div>
        </fieldset>
      </div>
      {error ? (
        <p role="alert" className="settings-message settings-message-error">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="settings-message">
          {notice}
        </p>
      ) : null}
      <div className="settings-request-history">
        <div className="settings-history-heading">
          <h3>Request history</h3>
          <button
            type="button"
            className="settings-button settings-button-quiet"
            disabled={busy}
            onClick={() => {
              setError("");
              setRefresh((n) => n + 1);
            }}
          >
            Refresh data requests
          </button>
        </div>
        {!rows.length ? (
          <p className="settings-muted">
            No data requests yet. Your requests and their status will appear here.
          </p>
        ) : null}
        {rows.map((row) => (
          <article key={row.id} className="settings-request">
            <p className="settings-request-title">
              {row.kind === "EXPORT" ? "Learning data export" : "Account deletion"}
              <span className="settings-status">
                <StatusBadge state={row.state} />
              </span>
            </p>
            <p className="settings-request-id">Reference: {row.id}</p>
            {row.errorCode ? <p>{row.errorCode}</p> : null}
            <div className="settings-actions">
              <button
                type="button"
                className="settings-button settings-button-quiet"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    const detail = await privacyRequest(row.id);
                    setRows((current) => current.map((r) => (r.id === row.id ? detail : r)));
                    setNotice(
                      detail.steps
                        ?.map((s) => `${s.service}: ${displayLabel(s.state)}`)
                        .join(" · ") || `Saved state: ${displayLabel(detail.state)}`,
                    );
                  })
                }
              >
                Check request details
              </button>
              {row.kind === "EXPORT" && ["REQUESTED", "COMPLETED"].includes(row.state) ? (
                <button
                  type="button"
                  className="settings-button settings-button-quiet"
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
                  type="button"
                  className="settings-button settings-button-quiet"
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
            </div>
          </article>
        ))}
      </div>
    </SettingsSurface>
  );
}
