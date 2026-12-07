import assert from "node:assert/strict";
import test from "node:test";
import { recoveryGet, recoverySet, recoveryRemove, clearVolatileRecovery } from "./recoveryStorage";
import { commandKey } from "./ai";

function installStorage(
  t: { after: (cleanup: () => void) => void },
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem">,
) {
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { ...storage, length: 0, key: () => null, clear: () => {} },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else Reflect.deleteProperty(globalThis, "localStorage");
    clearVolatileRecovery();
  });
}

test("blocked storage never claims a durable backup, preserves current-tab intent and clears private memory on session end", (t) => {
  installStorage(t, {
    getItem() {
      throw new DOMException("Blocked", "SecurityError");
    },
    setItem() {
      throw new DOMException("Blocked", "SecurityError");
    },
    removeItem() {
      throw new DOMException("Blocked", "SecurityError");
    },
  });
  assert.equal(recoverySet("owner:attempt", "unsaved"), false);
  assert.equal(recoveryGet("owner:attempt"), "unsaved");
  const first = commandKey("owner:command", "body");
  assert.equal(commandKey("owner:command", "body"), first);
  assert.notEqual(commandKey("other:command", "body"), first);
  recoveryRemove("owner:attempt");
  assert.equal(recoveryGet("owner:attempt"), null);
  clearVolatileRecovery();
  assert.equal(recoveryGet("owner:command"), null);
});
test("a quota-denied write or removal does not resurrect stale disk values in the same tab", (t) => {
  installStorage(t, {
    getItem() {
      return "old";
    },
    setItem() {
      throw new DOMException("Quota", "QuotaExceededError");
    },
    removeItem() {
      throw new DOMException("Blocked", "SecurityError");
    },
  });
  recoverySet("owner:buffer", "new");
  assert.equal(recoveryGet("owner:buffer"), "new");
  recoveryRemove("owner:buffer");
  assert.equal(recoveryGet("owner:buffer"), null);
  clearVolatileRecovery();
});
