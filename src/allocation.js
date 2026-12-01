// Aqary Hub — allocation.js
// FIFO payment allocation: a payment is applied to the OLDEST due first
// (by dueDate; ties keep the caller's original order — a stable sort, so
// undated dues are paid in input order, as the original implementation
// did). Any remainder is credit.
// All amounts are integer minor units; allocation is deterministic.
import { assertNonNegativeAmount } from './money.js';
import { toUTCDate } from './periods.js';

function normaliseDue(due, index) {
  if (!due || typeof due !== 'object' || Array.isArray(due)) {
    throw new TypeError(`dues[${index}] must be an object with an amount`);
  }
  assertNonNegativeAmount(due.amount, `dues[${index}].amount`);
  let dueTime = null;
  if (due.dueDate !== undefined && due.dueDate !== null) {
    dueTime = toUTCDate(due.dueDate, `dues[${index}].dueDate`).getTime();
  }
  return { due, index, dueTime };
}

export function sortDuesFIFO(dues) {
  if (!Array.isArray(dues)) throw new TypeError('dues must be an array');
  const norm = dues.map(normaliseDue);
  norm.sort((a, b) => {
    if (a.dueTime !== null && b.dueTime !== null && a.dueTime !== b.dueTime) return a.dueTime - b.dueTime;
    if (a.dueTime !== null && b.dueTime === null) return -1;
    if (a.dueTime === null && b.dueTime !== null) return 1;
    return a.index - b.index; // same date (or both undated): input order
  });
  return norm.map((n) => n.due);
}

export function allocatePayment(payment, dues) {
  assertNonNegativeAmount(payment, 'payment');
  if (!Array.isArray(dues)) throw new TypeError('dues must be an array');
  const ordered = sortDuesFIFO(dues);
  let remaining = payment;
  const allocations = ordered.map((due) => {
    const paid = Math.min(remaining, due.amount);
    remaining -= paid;
    return { ...due, paid, outstanding: due.amount - paid, fullyPaid: paid === due.amount };
  });
  const totalPaid = payment - remaining;
  const totalOutstanding = allocations.reduce((s, a) => s + a.outstanding, 0);
  return { allocations, remainingCredit: remaining, totalPaid, totalOutstanding };
}

/** Apply an existing credit balance to dues (same FIFO rules). */
export function applyCredit(credit, dues) {
  return allocatePayment(credit, dues);
}

/**
 * Allocate a payment, then carry any remaining credit forward as a
 * synthetic credit entry. Returns the allocation plus the credit left.
 */
export function allocateWithCredit(payment, dues, existingCredit = 0) {
  assertNonNegativeAmount(existingCredit, 'existingCredit');
  const result = allocatePayment(payment + existingCredit, dues);
  return { ...result, appliedCredit: existingCredit };
}
