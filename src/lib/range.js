import { addDays, daysBetween } from './dates.js';

export const PRESETS = [7, 30, 90];
export const MAX_DAYS = 366;

// The last `days` days, ending today.
export function presetRange(todayISO, days) {
  return { from: addDays(todayISO, -(days - 1)), to: todayISO, days };
}

// YYYY-MM-DD that also exists in the calendar, so 2026-02-31 is rejected.
function isRealDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

// Check a range typed by the user. Returns { from, to, days } or { error }.
export function validateRange(from, to, todayISO) {
  if (!isRealDate(from) || !isRealDate(to)) return { error: 'Pick a start and an end date.' };
  if (from > to) return { error: 'The start date is after the end date.' };
  if (to > todayISO) return { error: 'The end date is in the future.' };
  const days = daysBetween(from, to) + 1;
  if (days > MAX_DAYS) return { error: `Keep the range to ${MAX_DAYS} days or fewer.` };
  return { from, to, days };
}
