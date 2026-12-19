import { test } from "node:test";
import assert from "node:assert/strict";
import { filterChecks, skillResults } from "./diagnostic";
import type { BankContent } from "./adaptive";
test("Diagnostic search preserves fresh-first ordering and applies all filters", () => {
  const a = {
    title: "School",
    objective: "Timeline",
    questions: [{ skillId: "grammar.tense" }],
    minutes: 5,
    difficulty: "B1",
  } as BankContent;
  assert.deepEqual(
    filterChecks(
      [a, { ...a, minutes: 15 }, { ...a, difficulty: "A1" }],
      " Grammar tense ",
      5,
      "B1",
    ),
    [a],
  );
  assert.equal(filterChecks([a], "timeline", 5, "").length, 1);
});
test("Missed answers appear first and a skipped skill receives no score", () => {
  const q = {
    questionId: "q",
    patternKey: "agreement",
    skillId: "a",
    answered: true,
    correct: true,
  };
  const result = skillResults({
    status: "COMPLETED",
    groundingStatus: "",
    findings: [],
    coverage: [q, { ...q, skillId: "b", answered: false }, { ...q, skillId: "c", correct: false }],
  });
  assert.deepEqual(
    result.map((r) => r.skill),
    ["c", "b", "a"],
  );
  assert.deepEqual(result[1], { skill: "b", correct: 0, skipped: 1, answered: 0 });
});
