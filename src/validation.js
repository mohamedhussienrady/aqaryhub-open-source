// Aqary Hub — validation.js
// Transaction / due / payment validation. `validate*` returns a list of
// human-readable error strings (empty = valid); `assert*` throws the
// first error. Nothing is silently coerced.
import { isValidDateInput, periodKey } from './periods.js';

export function validateTransaction(tx) {
  const errors = [];
  if (!tx || typeof tx !== 'object' || Array.isArray(tx)) return ['transaction must be an object'];
  if (typeof tx.id !== 'string' || tx.id.trim() === '') errors.push('id must be a non-empty string');
  if (!['due', 'payment', 'expense', 'adjustment'].includes(tx.type)) errors.push(`type must be one of due, payment, expense, adjustment (got ${String(tx.type)})`);
  if (!Number.isSafeInteger(tx.amount)) errors.push(`amount must be a safe integer in minor units (got ${String(tx.amount)})`);
  else if (tx.amount < 0) errors.push('amount must be >= 0');
  if (tx.currency !== undefined && (typeof tx.currency !== 'string' || !/^[A-Z]{3}$/.test(tx.currency))) errors.push(`currency must be a 3-letter code (got ${String(tx.currency)})`);
  if (tx.date !== undefined && tx.date !== null && !isValidDateInput(tx.date)) errors.push(`date is not a valid date (got ${String(tx.date)})`);
  if (tx.unitId !== undefined && (typeof tx.unitId !== 'string' || tx.unitId.trim() === '')) errors.push('unitId must be a non-empty string when present');
  if (tx.period !== undefined && (typeof tx.period !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(tx.period))) errors.push(`period must be "YYYY-MM" (got ${String(tx.period)})`);
  if (tx.date && tx.period && isValidDateInput(tx.date) && periodKey(tx.date) !== tx.period) errors.push(`period ${tx.period} does not match date ${String(tx.date)}`);
  return errors;
}

export function assertTransaction(tx) {
  const errors = validateTransaction(tx);
  if (errors.length) throw new Error(`Invalid transaction: ${errors.join('; ')}`);
  return tx;
}

export function validateDue(due) {
  const errors = validateTransaction({ ...due, type: 'due' });
  return errors;
}
export function validatePayment(payment) {
  const errors = validateTransaction({ ...payment, type: 'payment' });
  if (payment && Number.isSafeInteger(payment.amount) && payment.amount === 0) errors.push('payment amount must be > 0');
  return errors;
}
