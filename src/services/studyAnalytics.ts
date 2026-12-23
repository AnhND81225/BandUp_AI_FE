import type { Dashboard } from "./adaptive";

export type StudyRange = 7 | 30;
type Day = NonNullable<Dashboard["studyTime"]>[number];

// The service anchors the calendar to the learner's timezone. Never infer time from attempts.
export function studyAnalytics(
  today: string | undefined,
  history: Day[] | undefined,
  range: StudyRange,
  dailyMinutes?: number,
) {
  if (
    !today ||
    !Array.isArray(history) ||
    ![7, 30, 60].includes(history.length) ||
    history.length < range
  )
    return null;
  const last = Date.parse(today + "T00:00:00Z");
  if (!Number.isFinite(last) || new Date(last).toISOString().slice(0, 10) !== today) return null;
  for (let i = 0; i < history.length; i++) {
    const row = history[i];
    const expected = new Date(last - (history.length - 1 - i) * 86400000)
      .toISOString()
      .slice(0, 10);
    if (!row || row.studyDate !== expected || !Number.isSafeInteger(row.seconds) || row.seconds < 0)
      return null;
  }
  const rows = history.slice(-range);
  const sum = (days: Day[]) => days.reduce((n, d) => n + d.seconds, 0);
  const total = sum(rows);
  const previous = history.length >= 2 * range ? sum(history.slice(-2 * range, -range)) : null;
  if (!Number.isSafeInteger(total) || (previous !== null && !Number.isSafeInteger(previous)))
    return null;
  return {
    rows,
    total,
    previous,
    average: Math.round(total / range),
    active: rows.filter((d) => d.seconds > 0).length,
    goalDays:
      dailyMinutes && Number.isSafeInteger(dailyMinutes) && dailyMinutes > 0
        ? rows.filter((d) => d.seconds >= dailyMinutes * 60).length
        : null,
  };
}
