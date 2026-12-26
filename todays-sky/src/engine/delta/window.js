// The delta map's date window: `before` days back, today, and `after` days ahead.
const DAY_MS = 86400000;

export function deltaWindow(today, before = 15, after = 15) {
  if (!Number.isInteger(before) || before < 0) throw new Error('deltaWindow: "before" must be a whole number ≥ 0');
  if (!Number.isInteger(after) || after < 0) throw new Error('deltaWindow: "after" must be a whole number ≥ 0');
  return {
    start: new Date(today.getTime() - before * DAY_MS),
    days: before + 1 + after,
    todayIndex: before,
  };
}
