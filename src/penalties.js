// Aqary Hub — penalties.js
// Configurable late-payment penalties. Integer minor units throughout.
// Types: 'fixed' | 'percent' (of outstanding) | 'per-day' |
//         'percent-per-day' (percent of outstanding per late day).
import { assertNonNegativeAmount, multiplyAmount } from './money.js';
import { daysBetween, toUTCDate } from './periods.js';

export const PENALTY_TYPES = Object.freeze(['fixed', 'percent', 'per-day', 'percent-per-day']);

export function daysLate(dueDate, asOfDate, graceDays = 0) {
  if (!Number.isSafeInteger(graceDays) || graceDays < 0) throw new RangeError(`Invalid graceDays: ${graceDays}`);
  const due = toUTCDate(dueDate, 'dueDate');
  const asOf = toUTCDate(asOfDate, 'asOfDate');
  const raw = daysBetween(due, asOf);
  return Math.max(0, raw - graceDays);
}

export function calculatePenalty({
  outstanding,
  dueDate,
  asOfDate,
  graceDays = 0,
  type = 'percent',
  rateBps = 0,        // basis points: 500 = 5% (for percent / percent-per-day)
  fixedAmount = 0,    // for 'fixed'
  perDayAmount = 0,   // for 'per-day'
  capAmount = null,   // optional maximum penalty (minor units)
  maxDays = null,     // optional cap on chargeable late days
} = {}) {
  assertNonNegativeAmount(outstanding, 'outstanding');
  if (!PENALTY_TYPES.includes(type)) throw new RangeError(`Unknown penalty type: ${type} (expected one of ${PENALTY_TYPES.join(', ')})`);
  if (!Number.isSafeInteger(rateBps) || rateBps < 0) throw new RangeError(`Invalid rateBps: ${rateBps}`);
  assertNonNegativeAmount(fixedAmount, 'fixedAmount');
  assertNonNegativeAmount(perDayAmount, 'perDayAmount');
  if (capAmount !== null) assertNonNegativeAmount(capAmount, 'capAmount');
  if (maxDays !== null && (!Number.isSafeInteger(maxDays) || maxDays < 0)) throw new RangeError(`Invalid maxDays: ${maxDays}`);

  let late = daysLate(dueDate, asOfDate, graceDays);
  if (maxDays !== null) late = Math.min(late, maxDays);
  let penalty = 0;
  if (late > 0 && outstanding > 0) {
    if (type === 'fixed') penalty = fixedAmount;
    else if (type === 'percent') penalty = multiplyAmount(outstanding, rateBps, 10_000, 'half-up');
    else if (type === 'per-day') penalty = perDayAmount * late;
    else if (type === 'percent-per-day') penalty = multiplyAmount(outstanding, rateBps * late, 10_000, 'half-up');
    if (!Number.isSafeInteger(penalty)) throw new RangeError('Penalty exceeds the safe-integer range');
  }
  if (capAmount !== null) penalty = Math.min(penalty, capAmount);
  return { penalty, daysLate: late, type, outstanding, capped: capAmount !== null && penalty >= capAmount && late > 0 };
}
