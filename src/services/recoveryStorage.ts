// Browser data is a recovery hint, never authorization or server-saved evidence.
const volatile = new Map<string, string | null>();
export function recoveryGet(key: string, area: "local" | "session" = "local") {
  const slot = `${area}:${key}`;
  if (volatile.has(slot)) return volatile.get(slot) ?? null;
  try {
    return (area === "local" ? localStorage : sessionStorage).getItem(key);
  } catch {
    return null;
  }
}

export function recoverySet(key: string, value: string, area: "local" | "session" = "local") {
  try {
    (area === "local" ? localStorage : sessionStorage).setItem(key, value);
    volatile.delete(`${area}:${key}`);
    return true;
  } catch {
    volatile.set(`${area}:${key}`, value);
    return false;
  }
}
export function recoveryRemove(key: string, area: "local" | "session" = "local") {
  try {
    (area === "local" ? localStorage : sessionStorage).removeItem(key);
    volatile.delete(`${area}:${key}`);
  } catch {
    volatile.set(`${area}:${key}`, null);
  }
}

export function clearVolatileRecovery() {
  volatile.clear();
}
export const localRecovery = {
  getItem: (key: string) => recoveryGet(key),
  setItem: (key: string, value: string) => recoverySet(key, value),
  removeItem: (key: string) => recoveryRemove(key),
};
export const sessionRecovery = {
  getItem: (key: string) => recoveryGet(key, "session"),
  setItem: (key: string, value: string) => recoverySet(key, value, "session"),
  removeItem: (key: string) => recoveryRemove(key, "session"),
};
