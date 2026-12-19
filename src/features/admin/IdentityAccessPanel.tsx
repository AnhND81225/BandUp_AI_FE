import { tr } from "../../i18n";
import { ActionPillButton } from "../../components/common/ActionPillButton";
import { displayLabel } from "../../components/common/StatusBadge";
import { useState, type FormEvent } from "react";
import { findIdentityUser, changeIdentityRole, type IdentityUser } from "../../services/identity";
import { useSessionSubject } from "../auth/AuthGate";
import { recoverySet } from "../../services/recoveryStorage";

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
          {tr("Account access")}
        </h3>
        <p>
          Learners use the learning workspace. Admin adds content, RAG, AI budgets and account
          management. Find an account by its exact email to manage Admin access.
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
        Verification is valid for five minutes. Your own Admin access is protected; initial owner
        setup is performed separately.
      </p>
      <form onSubmit={find} className="flex flex-wrap items-end gap-md">
        <label className="flex flex-col gap-xs flex-1 min-w-0">
          {tr("Account email")}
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
        <ActionPillButton
          type="submit"

          disabled={busy}
        >
          {tr("Find account")}
        </ActionPillButton>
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
            {tr("Reason for access change")}
            <textarea
              className="ui-control border border-border rounded p-sm"
              value={reason}
              maxLength={500}
              disabled={busy || pending !== null}
              onChange={(e) => setReason(e.target.value)}
              placeholder="State the operational reason; exclude passwords and private learning data."
            />
          </label>
          <ul className="flex flex-col gap-sm" aria-label={tr("Account roles")}>
            {user.availableRoles
              .filter((role) => role === "ADMIN")
              .map((role) => {
                const assigned = user.roles.includes(role);
                const inherited = assigned && !user.directRoles.includes(role);
                return (
                  <li
                    key={role}
                    className="ui-panel flex flex-wrap items-center justify-between gap-md p-md border border-border rounded"
                  >
                    <div>
                      <p>{tr("Admin")}</p>
                      <p className="text-body-sm">
                        Manage content, RAG, AI operations, budgets and account access.
                      </p>
                      <p className="text-body-sm">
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
                        busy ||
                        pending !== null ||
                        inherited ||
                        !reason.trim() ||
                        user.id === subject
                      }
                      onClick={() =>
                        setPending({ role, granted: !assigned, key: crypto.randomUUID() })
                      }
                    >
                      {assigned ? "Revoke" : "Grant"} {tr("Admin")}
                    </button>
                  </li>
                );
              })}
          </ul>
          {!user.availableRoles.includes("ADMIN") ? (
            <p role="status">Admin setup is required before this account can be managed here.</p>
          ) : null}
          {user.roles.some((role) => role !== "ADMIN") ? (
            <details>
              <summary>{tr("Advanced access details")}</summary>
              <p className="text-body-sm">
                Existing individual grants are retained. Removing Admin does not remove separately
                assigned access.
              </p>
              <p className="text-body-sm break-all">
                {user.roles
                  .filter((role) => role !== "ADMIN")
                  .map(displayLabel)
                  .join(", ")}
              </p>
            </details>
          ) : null}
          {pending ? (
            <div
              role="region"
              aria-label={tr("Confirm access change")}
              className="ui-panel p-lg border border-border rounded flex flex-col gap-md"
            >
              <p className="break-all">
                {pending.granted ? "Grant" : "Revoke"} full Admin access for {user.email}?
              </p>
              <p>
                {tr("Reason:")} {reason}
              </p>
              <div className="flex gap-md">
                <ActionPillButton
                  type="button"
                  tone={pending.granted ? "dark" : "danger"}
                  disabled={busy}
                  onClick={() => void confirm()}
                >
                  {tr("Confirm access change")}
                </ActionPillButton>
                <button
                  type="button"
                  className="ui-button"
                  disabled={busy}
                  onClick={() => setPending(null)}
                >
                  {tr("Cancel")}
                </button>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
