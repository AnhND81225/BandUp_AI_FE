import type { BankContent, BankOutcome } from "./adaptive";
export function filterChecks(bank: BankContent[], query: string, minutes: number, level: string) {
  const term = query.trim().toLowerCase();
  return bank.filter(
    (b) =>
      b.minutes <= minutes &&
      (!level || b.difficulty === level) &&
      [b.title, b.objective, ...b.questions.map((q) => q.skillId.replaceAll(".", " "))].some(
        (text) => text?.toLowerCase().includes(term),
      ),
  );
}
export function skillResults(feedback: NonNullable<BankOutcome["feedback"]>) {
  const groups = new Map<
    string,
    { skill: string; answered: number; correct: number; skipped: number }
  >();
  for (const q of feedback.coverage) {
    const r = groups.get(q.skillId) ?? { skill: q.skillId, answered: 0, correct: 0, skipped: 0 };
    if (!q.answered) r.skipped++;
    else {
      r.answered++;
      if (q.correct) r.correct++;
    }
    groups.set(r.skill, r);
  }
  return [...groups.values()].sort(
    (a, b) => b.answered - b.correct - (a.answered - a.correct) || b.skipped - a.skipped,
  );
}
