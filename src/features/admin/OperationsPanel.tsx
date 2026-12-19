import { tr } from "../../i18n";
import { StatusBadge, displayLabel } from "../../components/common/StatusBadge";
import { useEffect, useState } from "react";
import {
  incidents,
  incidentAction,
  privacyRequests,
  privacyAction,
  type Incident,
  type PrivacyRequest,
} from "../../services/operations";
import { commandKey } from "../../services/ai";
import { useSessionSubject } from "../auth/AuthGate";
import { reauthenticatePrivacy } from "../settings/PrivacyPanel";
export function OperationsPanel({
  permissions,
  privacy = false,
}: {
  permissions: string[];
  privacy?: boolean;
}) {
  const subject = useSessionSubject();
  const read = permissions.includes(privacy ? "privacy:manage" : "incidents:read"),
    operate = permissions.includes(privacy ? "privacy:manage" : "incidents:operate");
  const [rows, setRows] = useState<(Incident | PrivacyRequest)[]>([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [reason, setReason] = useState(""),
    [refresh, setRefresh] = useState(0),
    [cursor, setCursor] = useState<string>(),
    [nextCursor, setNextCursor] = useState<string | null>(null);
  useEffect(() => {
    const abort = new AbortController();
    setRows([]);
    setError("");
    if (read)
      (privacy ? privacyRequests(true, abort.signal) : incidents(cursor, abort.signal))
        .then((r) => {
          if (!abort.signal.aborted) {
            if (Array.isArray(r)) {
              setRows(r);
              setNextCursor(null);
            } else {
              setRows(r.items);
              setNextCursor(r.nextCursor);
            }
          }
        })
        .catch((e) => {
          if (!abort.signal.aborted) setError(e.message);
        });
    return () => abort.abort();
  }, [read, privacy, refresh, cursor]);
  async function act(
    row: Incident | PrivacyRequest,
    action: "acknowledge" | "resolve" | "approve",
  ) {
    setBusy(true);
    setError("");
    try {
      const key = commandKey(
        `bandup_ops:${encodeURIComponent(subject)}:${row.id}:${action}`,
        JSON.stringify([row.version, reason]),
      );
      if (action === "approve") await privacyAction(row as PrivacyRequest, action, reason, key);
      else await incidentAction(row as Incident, action, reason, key);
      setRefresh((n) => n + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Check the saved state before retrying.");
    } finally {
      setBusy(false);
    }
  }
  if (!read) return <p role="status">This account has no permission for this operation.</p>;
  return (
    <section className="flex flex-col gap-md">
      <button
        className="ui-button"
        disabled={busy}
        onClick={() => {
          setCursor(undefined);
          setRefresh((n) => n + 1);
        }}
      >
        {tr("Refresh saved operations")}
      </button>
      {privacy ? (
        <>
          <p>
            Approval queues controlled processing. It does not erase data immediately. Retained
            copies remain under independent review; no automatic age-based deletion.
          </p>
          <button className="ui-button" onClick={reauthenticatePrivacy}>
            {tr("Verify identity again")}
          </button>
        </>
      ) : (
        <p>Redacted operational metadata. Resolution requires operator review.</p>
      )}
      {error ? <p role="alert">{error}</p> : null}
      {operate ? (
        <label>
          Review reason (exclude private data)
          <input
            className="ui-control border border-border rounded p-sm w-full"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={1000}
          />
        </label>
      ) : null}
      {!rows.length && !error ? <p role="status">No saved operations on this page.</p> : null}
      {rows.map((row) => (
        <article
          key={row.id}
          className="ui-panel border border-border rounded p-md flex flex-col gap-sm"
        >
          <p className="break-all">{row.id}</p>
          <p>
            <StatusBadge state={row.state} /> {tr("· version")} {row.version}
          </p>
          {"service" in row ? (
            <p>
              {row.service} · {row.errorCode} · {row.severity} · {row.occurrences}{" "}
              {tr("occurrences")}
            </p>
          ) : (
            <p>
              {displayLabel(row.kind)} · {new Date(row.createdAt).toLocaleString()}
            </p>
          )}
          {operate ? (
            <div className="flex flex-wrap gap-md">
              {privacy ? (
                <button
                  className="ui-button"
                  disabled={busy || reason.trim().length < 8 || row.state !== "REQUESTED"}
                  onClick={() => act(row, "approve")}
                >
                  {tr("Approve controlled deletion")}
                </button>
              ) : (
                <>
                  <button
                    className="ui-button"
                    disabled={busy || reason.trim().length < 8 || row.state !== "OPEN"}
                    onClick={() => act(row, "acknowledge")}
                  >
                    {tr("Acknowledge incident")}
                  </button>
                  <button
                    className="ui-button"
                    disabled={busy || reason.trim().length < 8 || row.state === "RESOLVED"}
                    onClick={() => act(row, "resolve")}
                  >
                    {tr("Resolve incident")}
                  </button>
                </>
              )}
            </div>
          ) : null}
        </article>
      ))}
      {!privacy && nextCursor ? (
        <button
          className="ui-button"
          disabled={busy}
          onClick={() => setCursor(nextCursor ?? undefined)}
        >
          {tr("Next incident page")}
        </button>
      ) : null}
      {privacy ? (
        <p>
          Up to50 requests shown. Use the controlled operator receipt for step-level verification.
        </p>
      ) : null}
    </section>
  );
}
