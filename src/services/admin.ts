import { api } from "./api";

export interface AdminPermissions {
  roles: string[];
  permissions: string[];
}
export async function loadAdminPermissions(signal?: AbortSignal): Promise<AdminPermissions> {
  const snapshot = await api<AdminPermissions>("/admin/me/permissions", { signal });
  if (
    !Array.isArray(snapshot.roles) ||
    !Array.isArray(snapshot.permissions) ||
    !snapshot.roles.every((role) => typeof role === "string") ||
    !snapshot.permissions.every((grant) => typeof grant === "string") ||
    !snapshot.permissions.includes("admin:access")
  )
    throw new Error("Admin access could not be verified. Retry or contact your administrator.");
  return snapshot;
}
