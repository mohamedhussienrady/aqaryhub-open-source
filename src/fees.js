// Aqary Hub — fees.js
// Monthly maintenance-fee calculations. Integer minor units throughout.
import { assertNonNegativeAmount, multiplyAmount, sumAmounts } from './money.js';
import { daysInMonth, toUTCDate } from './periods.js';

export function monthlyFee({ baseFee, perSquareMetre = 0, areaSqm = 0, fixedExtras = 0 } = {}) {
  assertNonNegativeAmount(baseFee, 'baseFee');
  assertNonNegativeAmount(perSquareMetre, 'perSquareMetre');
  if (typeof areaSqm !== 'number' || !Number.isFinite(areaSqm) || areaSqm < 0) {
    throw new RangeError(`Invalid areaSqm: ${String(areaSqm)} (must be a finite number >= 0)`);
  }
  assertNonNegativeAmount(fixedExtras, 'fixedExtras');
  // perSquareMetre is minor units per sqm; areaSqm may be fractional (e.g. 82.5)
  // so area is handled as a rational: areaSqm * 10 / 10 to stay exact.
  if (typeof areaSqm === 'number' && !Number.isInteger(areaSqm)) {
    const scaled = Math.round(areaSqm * 10);
    if (Math.abs(areaSqm * 10 - scaled) > 1e-9) throw new RangeError('areaSqm supports at most 1 decimal place');
    const areaPart = multiplyAmount(perSquareMetre, scaled, 10, 'half-up');
    return baseFee + areaPart + fixedExtras;
  }
  const areaPart = multiplyAmount(perSquareMetre, areaSqm, 1, 'half-up');
  return baseFee + areaPart + fixedExtras;
}

/** Pro-rata fee for part of a month: fee * daysOccupied / daysInMonth. */
export function prorataFee(monthlyFeeAmount, daysOccupied, year, month) {
  assertNonNegativeAmount(monthlyFeeAmount, 'monthlyFeeAmount');
  if (!Number.isSafeInteger(daysOccupied) || daysOccupied < 0) throw new RangeError(`Invalid daysOccupied: ${daysOccupied}`);
  const dim = daysInMonth(year, month);
  if (daysOccupied > dim) throw new RangeError(`daysOccupied ${daysOccupied} exceeds days in month (${dim})`);
  return multiplyAmount(monthlyFeeAmount, daysOccupied, dim, 'half-up');
}

/** Fee for N whole months. */
export function feeForMonths(monthlyFeeAmount, months) {
  assertNonNegativeAmount(monthlyFeeAmount, 'monthlyFeeAmount');
  if (!Number.isSafeInteger(months) || months < 0) throw new RangeError(`Invalid months: ${months}`);
  const total = monthlyFeeAmount * months;
  if (!Number.isSafeInteger(total)) throw new RangeError('feeForMonths result exceeds the safe-integer range');
  return total;
}

/** Build a due entry for a unit/period. */
export function buildDue({ id, unitId, period, amount, dueDate }) {
  if (typeof id !== 'string' || id.trim() === '') throw new TypeError('due id must be a non-empty string');
  if (typeof unitId !== 'string' || unitId.trim() === '') throw new TypeError('due unitId must be a non-empty string');
  if (typeof period !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) throw new TypeError(`Invalid period: ${period} (expected "YYYY-MM")`);
  assertNonNegativeAmount(amount, 'amount');
  const due = { id, unitId, period, amount };
  if (dueDate !== undefined && dueDate !== null) due.dueDate = toUTCDate(dueDate, 'dueDate').toISOString().slice(0, 10);
  return due;
}

/** Total of a list of dues (checked: throws past the safe-integer range). */
export function totalDues(dues) {
  if (!Array.isArray(dues)) throw new TypeError('dues must be an array');
  return sumAmounts(dues.map((d, i) => assertNonNegativeAmount(d?.amount, `dues[${i}].amount`)));
}
