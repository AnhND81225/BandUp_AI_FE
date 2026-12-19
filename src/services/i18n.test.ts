import assert from "node:assert/strict";
import test from "node:test";
import i18n, { tr } from "../i18n";

test("English and Vietnamese have matching labels and preserve unknown text", async () => {
  const en = i18n.getResourceBundle("en", "translation");
  const vi = i18n.getResourceBundle("vi", "translation");
  assert.deepEqual(Object.keys(vi).sort(), Object.keys(en).sort());
  for (const key of Object.keys(en)) {
    assert.ok(en[key].trim() && vi[key].trim(), key);
  }
  await i18n.changeLanguage("vi");
  assert.equal(tr("Profile & Study Settings"), "Hồ sơ và cài đặt");
  assert.equal(tr("Untranslated example"), "Untranslated example");
});
