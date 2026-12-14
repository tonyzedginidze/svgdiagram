const DAY_MS = 86400000;
const DATE_PATTERN = /^(?!0000)\d{4}-\d{2}-\d{2}$/;

// A real Gregorian YYYY-MM-DD date in years 0001–9999, as whole days since 1970-01-01, so the difference between two
// dates is the number of elapsed days. Rollovers such as 2026-02-30 are rejected, never moved to another day.
export function calendarDay(value, field) {
  if (typeof value !== "string" || !DATE_PATTERN.test(value)) throw new TypeError(`${field} must be a YYYY-MM-DD date in years 0001–9999`);
  const instant = Date.parse(`${value}T00:00:00Z`);
  if (!Number.isFinite(instant) || new Date(instant).toISOString().slice(0, 10) !== value) throw new TypeError(`${field} must be a real Gregorian calendar date, not ${value}`);
  return instant / DAY_MS;
}

// The YYYY-MM-DD date of a calendarDay.
export function calendarDate(day) {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

// The YYYY-MM months that the calendarDays first through last touch, in order.
export function calendarMonths(first, last) {
  const months = [];
  for (let day = first; day <= last; day += 1) {
    const month = calendarDate(day).slice(0, 7);
    if (months.at(-1) !== month) months.push(month);
  }
  return months;
}
