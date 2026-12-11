import { api } from "./api";

export interface IdentityUser {
  id: string;
  email: string;
  enabled: boolean;
  roles: string[];
  directRoles: string[];
  availableRoles: string[];
}

function checkedUser(value: IdentityUser): IdentityUser {
  const allowed = new Set([
    "ADMIN",
    "AI_VIEWER",
    "AI_OPERATOR",
    "AI_BUDGET_MANAGER",
    "KNOWLEDGE_AUTHOR",
    "KNOWLEDGE_REVIEWER",
    "KNOWLEDGE_PUBLISHER",
  ]);
  if (
    !value ||
    typeof value.id !== "string" ||
    !/^[a-f0-9-]{36}$/i.test(value.id) ||
    typeof value.email !== "string" ||
    typeof value.enabled !== "boolean" ||
    ![value.roles, value.directRoles, value.availableRoles].every(
      (roles) =>
        Array.isArray(roles) &&
        roles.every((role) => allowed.has(role)) &&
        new Set(roles).size === roles.length,
    )
  )
    throw new Error("Account access could not be verified. Search again before changing a role.");
  return value;
}

export function findIdentityUser(email: string, signal?: AbortSignal) {
  return api<IdentityUser>(`/admin/identity/users?email=${encodeURIComponent(email.trim())}`, {
    signal,
  }).then(checkedUser);
}

export function changeIdentityRole(
  user: IdentityUser,
  role: string,
  granted: boolean,
  reason: string,
  key: string,
) {
  return api<IdentityUser>(`/admin/identity/users/${encodeURIComponent(user.id)}/roles`, {
    method: "POST",
    headers: { "Idempotency-Key": key },
    body: JSON.stringify({ role, granted, reason }),
  }).then(checkedUser);
}
