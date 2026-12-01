// Aqary Hub - Open Source Financial Utilities
// All monetary amounts are expressed in integer minor units.
// Backward compatible: calculateBalance and allocatePayment keep their
// original signatures and return shapes. allocatePayment now also sorts
// dues FIFO by dueDate (oldest first) when a date is present, validates
// the dues array and each due, and reports totalPaid / totalOutstanding.
import { assertNonNegativeAmount } from './money.js';

export { calculateBalance } from './balance.js';
export { allocatePayment } from './allocation.js';
export { calculateBalance as calcBalance } from './balance.js';
export { allocatePayment as allocate } from './allocation.js';

/** Original internal helper, kept for compatibility: throws on invalid amounts. */
export function validateAmount(amount) {
  assertNonNegativeAmount(amount, 'amount');
}
