// Aqary Hub — periods.js
// Date and accounting-period utilities. All day math is done in UTC so
// results are deterministic regardless of the host timezone / DST.
export function isLeapYear(year) {
  if (!Number.isSafeInteger(year)) throw new TypeError(`Invalid year: ${year}`);
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year, month) {
  if (!Number.isSafeInteger(year)) throw new TypeError(`Invalid year: ${year}`);
  if (!Number.isSafeInteger(month) || month < 1 || month > 12) throw new RangeError(`Invalid month: ${month} (1-12)`);
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Accept a Date, an ISO date string, or a timestamp; return a UTC-midnight Date. Throws on invalid input. */
export function toUTCDate(value, name = 'date') {
  let d;
  if (value instanceof Date) d = new Date(value.getTime());
  else if (typeof value === 'string' || typeof value === 'number') d = new Date(value);
  else throw new TypeError(`Invalid ${name}: ${String(value)} (expected Date, ISO string or timestamp)`);
  if (Number.isNaN(d.getTime())) throw new TypeError(`Invalid ${name}: ${String(value)} (not a real date)`);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export function isValidDateInput(value) {
  try { toUTCDate(value); return true; } catch { return false; }
}

/** Whole calendar days from `a` to `b` (b - a), UTC. Negative when b is earlier. */
export function daysBetween(a, b) {
  const da = toUTCDate(a, 'start date');
  const db = toUTCDate(b, 'end date');
  return Math.round((db.getTime() - da.getTime()) / 86_400_000);
}

export function addDays(date, days) {
  if (!Number.isSafeInteger(days)) throw new TypeError(`Invalid days: ${days}`);
  const d = toUTCDate(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

export function periodKey(date) {
  const d = toUTCDate(date);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function parsePeriodKey(key) {
  if (typeof key !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(key)) {
    throw new TypeError(`Invalid period key: ${String(key)} (expected "YYYY-MM")`);
  }
  const [year, month] = key.split('-').map(Number);
  return { year, month };
}

export function monthStart(yearOrDate, month) {
  if (month === undefined) {
    const d = toUTCDate(yearOrDate);
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
  }
  if (!Number.isSafeInteger(yearOrDate)) throw new TypeError(`Invalid year: ${yearOrDate}`);
  if (!Number.isSafeInteger(month) || month < 1 || month > 12) throw new RangeError(`Invalid month: ${month}`);
  return new Date(Date.UTC(yearOrDate, month - 1, 1));
}

export function monthEnd(yearOrDate, month) {
  const start = monthStart(yearOrDate, month);
  return new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0));
}

export function addMonths(date, months) {
  if (!Number.isSafeInteger(months)) throw new TypeError(`Invalid months: ${months}`);
  const d = toUTCDate(date);
  const day = d.getUTCDate();
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1));
  const last = daysInMonth(target.getUTCFullYear(), target.getUTCMonth() + 1);
  target.setUTCDate(Math.min(day, last)); // clamp: Jan 31 + 1 month -> Feb 28/29
  return target;
}

export function nextPeriod(key) {
  const { year, month } = parsePeriodKey(key);
  const d = addMonths(new Date(Date.UTC(year, month - 1, 1)), 1);
  return periodKey(d);
}
export function previousPeriod(key) {
  const { year, month } = parsePeriodKey(key);
  const d = addMonths(new Date(Date.UTC(year, month - 1, 1)), -1);
  return periodKey(d);
}

/** Inclusive list of "YYYY-MM" keys from start to end. */
export function periodRange(startKey, endKey) {
  parsePeriodKey(startKey); parsePeriodKey(endKey);
  if (startKey > endKey) throw new RangeError(`Invalid range: start ${startKey} is after end ${endKey}`);
  const out = [];
  let cur = startKey;
  while (cur <= endKey) { out.push(cur); cur = nextPeriod(cur); }
  return out;
}

/** Due date for a period: the `dayOfMonth`-th, clamped to the month's last day. */
export function dueDateForPeriod(key, dayOfMonth = 1) {
  const { year, month } = parsePeriodKey(key);
  if (!Number.isSafeInteger(dayOfMonth) || dayOfMonth < 1 || dayOfMonth > 31) {
    throw new RangeError(`Invalid dayOfMonth: ${dayOfMonth} (1-31)`);
  }
  const last = daysInMonth(year, month);
  return new Date(Date.UTC(year, month - 1, Math.min(dayOfMonth, last)));
}

export function isDateInPeriod(date, key) {
  return periodKey(date) === key;
}

export function isoDate(date) {
  return toUTCDate(date).toISOString().slice(0, 10);
}
