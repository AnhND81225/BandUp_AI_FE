import test from "node:test";
import assert from "node:assert/strict";
import { previewableFindings, type Finding } from "./assessment";
const item: Finding = {
  id: "1",
  quote: "go",
  start: 3,
  end: 5,
  suggestion: "goes",
  category: "Grammar",
  skillId: "agreement",
  criterion: "Grammar",
  confidence: 1,
  explanation: "",
  hint1: "",
  hint2: "",
};
test("preview uses exact UTF-16 spans and allows adjacent edits", () => {
  const items = [item, { ...item, id: "2", start: 5, end: 7 }];
  assert.deepEqual(previewableFindings("🌎 gogo", items), items);
});
test("no preview for missing or unsafe replacements, stale quotes or ambiguous edits", () => {
  for (const suggestion of [undefined, " ", "go", "a\nb", "\ud800", "a".repeat(2001)])
    assert.deepEqual(previewableFindings("🌎 go", [{ ...item, suggestion }]), []);
  assert.deepEqual(previewableFindings("🌎 no", [item]), []);
  for (const other of [
    { ...item, id: "2" },
    { ...item, start: 5, end: 7 },
  ])
    assert.deepEqual(previewableFindings("🌎 gogo", [item, other]), []);
});
