import type { AdminConsoleState } from "./useAdminConsole";
import { PERMISSION_LABELS } from "../../data/mockAdminConsole";

export function AdminPermissions({ state }: { state: AdminConsoleState }) {
  const { roles, auditLog, activeOperator, canEditRbac, handleTogglePermission } = state;
  return (
    <section className="grid grid-cols-1 xl:grid-cols-12 gap-xl items-start">
      <article className="min-w-0 xl:col-span-8 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-lg">
        <div className="flex flex-wrap items-center justify-between gap-md">
          <div className="flex flex-col gap-xs">
            <h2 className="font-title text-title-lg text-on-surface">Operational RBAC Matrix</h2>
            <p className="font-body text-body-sm text-on-surface-secondary">
              Toggle operator capabilities across roles. Switch the top-right "Simulate role"
              selector to verify permission enforcement across tabs.
            </p>
          </div>
          {!canEditRbac ? (
            <span className="px-md py-xs rounded-sm bg-warning-container text-on-warning-container font-label text-label-sm">
              Locked for {activeOperator.roleName}
            </span>
          ) : null}
        </div>

        <div
          role="region"
          aria-label="Demo operator permissions"
          tabIndex={0}
          className="overflow-x-auto min-w-0 max-w-full"
        >
          <table
            aria-label="Demo operator permissions"
            className="w-full border-collapse text-left"
          >
            <thead>
              <tr className="border-b border-border font-label text-label-sm text-on-surface-secondary">
                <th className="py-sm pr-md">Capability</th>
                {roles.map((r) => (
                  <th key={r.id} className="py-sm px-sm text-center whitespace-nowrap">
                    <div className="flex flex-col items-center">
                      <span className="text-on-surface">{r.roleName}</span>
                      <span className="font-mono tabular-nums">{r.memberCount} ops</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-body text-body-sm">
              {PERMISSION_LABELS.map((perm) => (
                <tr key={perm.key} className="hover:bg-background">
                  <td className="py-md pr-md">
                    <div className="flex flex-col">
                      <span className="font-label text-label-md text-on-surface">{perm.label}</span>
                      <span className="font-body text-body-sm text-on-surface-secondary">
                        {perm.scope}
                      </span>
                    </div>
                  </td>
                  {roles.map((role) => {
                    const enabled = role.permissions[perm.key];
                    return (
                      <td key={role.id} className="py-md px-sm text-center">
                        <button
                          type="button"
                          disabled={
                            !canEditRbac ||
                            (role.id === "role-super-admin" && perm.key === "edit_rbac_policies")
                          }
                          aria-pressed={enabled}
                          aria-label={`${perm.label} for ${role.roleName}`}
                          onClick={() => handleTogglePermission(role.id, perm.key)}
                          className={`px-md py-xs rounded-sm font-label text-label-sm whitespace-nowrap ${
                            enabled
                              ? "bg-success-container text-on-success-container"
                              : "bg-surface-subtle text-on-surface-secondary"
                          }`}
                        >
                          {enabled ? "Allowed" : "Denied"}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>

      {/* Operator Audit Log */}
      <aside className="min-w-0 xl:col-span-4 bg-surface border border-border rounded-lg p-xl shadow-sm flex flex-col gap-md">
        <h2 className="font-title text-title-lg text-on-surface">Operations Audit Log</h2>
        <p className="font-body text-body-sm text-on-surface-secondary">
          Recent simulated changes for this page session only. This is not a durable server audit
          trail.
        </p>
        <div className="flex flex-col gap-sm">
          {auditLog.map((entry) => (
            <div
              key={entry.id}
              className="p-md rounded-md bg-background border border-border flex flex-col gap-xs"
            >
              <div className="flex items-center justify-between gap-sm font-mono text-label-sm text-on-surface-secondary tabular-nums">
                <span>{entry.timestamp}</span>
                <span className="truncate">{entry.target}</span>
              </div>
              <p className="font-body text-body-sm text-on-surface">{entry.action}</p>
              <span className="font-label text-label-sm text-on-surface-secondary">
                By {entry.actor}
              </span>
            </div>
          ))}
        </div>
      </aside>
    </section>
  );
}
