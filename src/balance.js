// Aqary Hub — balance.js
// Outstanding-debt / credit balances. Amounts are integer minor units.
import { assertNonNegativeAmount, assertSafeAmount, sumAmounts } from './money.js';

export function calculateBalance(totalDues, totalPayments) {
  assertNonNegativeAmount(totalDues, 'totalDues');
  assertNonNegativeAmount(totalPayments, 'totalPayments');
  return {
    outstanding: Math.max(0, totalDues - totalPayments),
    credit: Math.max(0, totalPayments - totalDues),
  };
}

/** Balance from lists of dues and payments: [{ amount }]. */
export function balanceFromLists(dues, payments) {
  if (!Array.isArray(dues)) throw new TypeError('dues must be an array');
  if (!Array.isArray(payments)) throw new TypeError('payments must be an array');
  const totalDues = sumAmounts(dues.map((d, i) => {
    if (!d || typeof d !== 'object') throw new TypeError(`due[${i}] must be an object with an amount`);
    return assertNonNegativeAmount(d.amount, `due[${i}].amount`);
  }));
  const totalPayments = sumAmounts(payments.map((p, i) => {
    if (!p || typeof p !== 'object') throw new TypeError(`payment[${i}] must be an object with an amount`);
    return assertNonNegativeAmount(p.amount, `payment[${i}].amount`);
  }));
  return { totalDues, totalPayments, ...calculateBalance(totalDues, totalPayments) };
}

/** Per-unit (apartment) balance from its dues and payments. */
export function unitBalance(unitId, dues, payments) {
  if (typeof unitId !== 'string' || unitId.trim() === '') throw new TypeError('unitId must be a non-empty string');
  const mine = (list) => list.filter((x) => x.unitId === unitId);
  return { unitId, ...balanceFromLists(mine(dues), mine(payments)) };
}

/** True when nothing is owed and no credit remains. */
export function isSettled(balance) {
  if (!balance || typeof balance !== 'object') throw new TypeError('balance must be an object');
  assertSafeAmount(balance.outstanding, 'balance.outstanding');
  assertSafeAmount(balance.credit, 'balance.credit');
  return balance.outstanding === 0 && balance.credit === 0;
}
