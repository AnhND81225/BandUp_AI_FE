import { useState, type FormEvent } from "react";
import { findIdentityUser, changeIdentityRole, type IdentityUser } from "../../services/identity";
import { useSessionSubject } from "../auth/AuthGate";
import { recoverySet } from "../../services/recoveryStorage";

const labels: Record<string, string> = {
  AI_VIEWER: "View AI operations",
  AI_OPERATOR: "Operate AI jobs and incidents",
  AI_BUDGET_MANAGER: "Manage AI budgets",
  KNOWLEDGE_AUTHOR: "Create and import learning content",
  KNOWLEDGE_REVIEWER: "Review assigned content independently",
  KNOWLEDGE_PUBLISHER: "Publish content and manage RAG",
};

export function IdentityAccessPanel({ permissions }: { permissions: string[] }) {
  const subject = useSessionSubject();
  const [email, setEmail] = useState("");
  const [user, setUser] = useState<IdentityUser | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState<{ role: string; granted: boolean; key: string } | null>(
    null,
  );
  if (!permissions.includes("identity:roles:manage"))
    return <p role="status">A security administrator is required to manage account access.</p>;

  async function find(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setUser(null);
    setPending(null);
    setReason("");
    setMessage("");
    try {
      setUser(await findIdentityUser(email));
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Account lookup failed. Retry the search.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function confirm() {
    if (!user || !pending) return;
    setBusy(true);
    setMessage("");
    try {
      setUser(
        await changeIdentityRole(user, pending.role, pending.granted, reason.trim(), pending.key),
      );
      setPending(null);
      setReason("");
      setMessage(
        "Access change verified and audited. Ask this user to sign out and sign in again.",
      );
    } catch (error) {
      // A timeout can happen after the IdP applies a change. Never retry a mutation automatically.
      setPending(null);
      setUser(null);
      setMessage(
        `${error instanceof Error ? error.message : "The change could not be confirmed."} Search this account again and check its roles before another change.`,
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="flex flex-col gap-lg" aria-labelledby="identity-heading">
      <div>
        <h3 id="identity-heading" className="font-title text-title-lg">
          Account access
        </h3>
        <p>
          Find a registered account by its exact email. Each change requires a reason and is
          audited.
        </p>
      </div>
      <button
        type="button"
        className="ui-button self-start border border-border rounded px-lg py-sm"
        disabled={busy}
        onClick={() => {
          recoverySet("bandup_return_hash", "#admin", "session");
          window.location.assign("/oauth2/authorization/bandup?action=access");
        }}
      >
        Verify identity to manage access
      </button>
      <p className="text-body-sm text-on-surface-secondary">
        Verification is valid for five minutes. Security administrator access is provisioned
        separately; you cannot change your own roles here.
      </p>
      <form onSubmit={find} className="flex flex-wrap items-end gap-md">
        <label className="flex flex-col gap-xs flex-1 min-w-0">
          Account email
          <input
            className="ui-control border border-border rounded p-sm w-full"
            type="email"
            required
            maxLength={254}
            autoComplete="off"
            value={email}
            disabled={busy}
            onChange={(e) => {
              setEmail(e.target.value);
              setUser(null);
              setPending(null);
            }}
          />
        </label>
        <button
          type="submit"
          className="ui-button border border-border rounded px-lg py-sm"
          disabled={busy}
        >
          Find account
        </button>
      </form>
      {message ? <p role="status">{message}</p> : null}
      {busy ? <p role="status">Checking saved account access…</p> : null}
      {user ? (
        <>
          <p className="break-all">
            {user.email} · {user.enabled ? "Enabled" : "Disabled"}
          </p>
          {user.id === subject ? (
            <p role="status">Your own access is protected from changes in this panel.</p>
          ) : null}
          <label className="flex flex-col gap-xs">
            Reason for access change
            <textarea
              className="ui-control border border-border rounded p-sm"
              value={reason}
              maxLength={500}
              disabled={busy || pending !== null}
              onChange={(e) => setReason(e.target.value)}
              placeholder="State the operational reason; exclude passwords and private learning data."
            />
          </label>
          <ul className="flex flex-col gap-sm" aria-label="Account roles">
            {user.availableRoles.map((role) => {
              const assigned = user.roles.includes(role);
              const inherited = assigned && !user.directRoles.includes(role);
              return (
                <li
                  key={role}
                  className="ui-panel flex flex-wrap items-center justify-between gap-md p-md border border-border rounded"
                >
                  <div>
                    <p>{labels[role] ?? role}</p>
                    <p className="text-body-sm">
                      {role} ·{" "}
                      {inherited
                        ? "Inherited from a group or composite role"
                        : assigned
                          ? "Assigned directly"
                          : "Not effective"}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="ui-button border border-border rounded px-md py-sm"
                    disabled={
                      busy || pending !== null || inherited || !reason.trim() || user.id === subject
                    }
                    onClick={() =>
                      setPending({ role, granted: !assigned, key: crypto.randomUUID() })
                    }
                  >
                    {assigned ? "Revoke" : "Grant"} {role}
                  </button>
                </li>
              );
            })}
          </ul>
          {pending ? (
            <div
              role="region"
              aria-label="Confirm access change"
              className="ui-panel p-lg border border-border rounded flex flex-col gap-md"
            >
              <p className="break-all">
                {pending.granted ? "Grant" : "Revoke"} {pending.role} for {user.email}?
              </p>
              <p>Reason: {reason}</p>
              <div className="flex gap-md">
                <button
                  type="button"
                  className="ui-button bg-primary-container rounded px-lg py-sm"
                  disabled={busy}
                  onClick={() => void confirm()}
                >
                  Confirm access change
                </button>
                <button
                  type="button"
                  className="ui-button"
                  disabled={busy}
                  onClick={() => setPending(null)}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
