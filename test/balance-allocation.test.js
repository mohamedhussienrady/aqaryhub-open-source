// Tests: balance.js + allocation.js — FIFO, partial, overpayment, zero, large.
import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateBalance, balanceFromLists, unitBalance, isSettled } from '../src/balance.js';
import { allocatePayment, applyCredit, allocateWithCredit, sortDuesFIFO } from '../src/allocation.js';

test('calculateBalance: outstanding, credit, zero', () => {
  assert.deepEqual(calculateBalance(100000, 60000), { outstanding: 40000, credit: 0 });
  assert.deepEqual(calculateBalance(60000, 100000), { outstanding: 0, credit: 40000 });
  assert.deepEqual(calculateBalance(0, 0), { outstanding: 0, credit: 0 });
  assert.deepEqual(calculateBalance(50000, 50000), { outstanding: 0, credit: 0 });
  assert.throws(() => calculateBalance(-1, 0), /must be >= 0/);
  assert.throws(() => calculateBalance(0.5, 0), /Invalid/);
  assert.throws(() => calculateBalance('100', 0), /Invalid/);
});

test('balanceFromLists and unitBalance', () => {
  const dues = [{ unitId: '101', amount: 50000 }, { unitId: '101', amount: 50000 }, { unitId: '102', amount: 50000 }];
  const payments = [{ unitId: '101', amount: 70000 }];
  assert.deepEqual(balanceFromLists(dues, payments), { totalDues: 150000, totalPayments: 70000, outstanding: 80000, credit: 0 });
  assert.deepEqual(unitBalance('101', dues, payments), { unitId: '101', totalDues: 100000, totalPayments: 70000, outstanding: 30000, credit: 0 });
  assert.equal(isSettled({ outstanding: 0, credit: 0 }), true);
  assert.equal(isSettled({ outstanding: 1, credit: 0 }), false);
  assert.throws(() => balanceFromLists('nope', []), /array/);
  assert.throws(() => balanceFromLists([{ amount: -5 }], []), /must be >= 0/);
  assert.throws(() => unitBalance('', dues, payments), /unitId/);
});

test('allocatePayment: exact, partial, overpayment, zero', () => {
  const dues = [{ id: 'a', amount: 50000 }, { id: 'b', amount: 50000 }];
  assert.deepEqual(allocatePayment(100000, dues).remainingCredit, 0);
  const partial = allocatePayment(60000, dues);
  assert.deepEqual(partial.allocations.map((a) => a.paid), [50000, 10000]);
  assert.deepEqual(partial.allocations.map((a) => a.outstanding), [0, 40000]);
  assert.equal(partial.allocations[0].fullyPaid, true);
  assert.equal(partial.allocations[1].fullyPaid, false);
  assert.equal(partial.totalPaid, 60000);
  assert.equal(partial.totalOutstanding, 40000);
  const over = allocatePayment(150000, dues);
  assert.equal(over.remainingCredit, 50000);
  assert.equal(over.totalOutstanding, 0);
  const zero = allocatePayment(0, dues);
  assert.equal(zero.remainingCredit, 0);
  assert.deepEqual(zero.allocations.map((a) => a.paid), [0, 0]);
  assert.deepEqual(allocatePayment(1000, []).allocations, []);
  assert.equal(allocatePayment(1000, []).remainingCredit, 1000);
});

test('allocatePayment: FIFO sorts by dueDate oldest first', () => {
  const dues = [
    { id: 'dec', amount: 50000, dueDate: '2026-12-01' },
    { id: 'oct', amount: 50000, dueDate: '2026-10-01' },
    { id: 'nov', amount: 50000, dueDate: '2026-11-01' },
  ];
  const r = allocatePayment(50000, dues);
  assert.deepEqual(r.allocations.map((a) => a.id), ['oct', 'nov', 'dec']);
  assert.equal(r.allocations[0].paid, 50000);
  assert.equal(r.allocations[1].paid, 0);
  // Dues without a date go after dated dues, in input order.
  assert.deepEqual(sortDuesFIFO([{ id: 'x', amount: 1 }, { id: 'y', amount: 1, dueDate: '2026-01-01' }]).map((d) => d.id), ['y', 'x']);
});

test('allocatePayment: invalid inputs throw with clear messages', () => {
  assert.throws(() => allocatePayment(-1, []), /payment/);
  assert.throws(() => allocatePayment(100, 'nope'), /array/);
  assert.throws(() => allocatePayment(100, [{ amount: -1 }]), /amount/);
  assert.throws(() => allocatePayment(100, [{ amount: 10.5 }]), /amount/);
  assert.throws(() => allocatePayment(100, [null]), /object/);
  assert.throws(() => allocatePayment(100, [{ amount: 1, dueDate: 'bogus' }]), /dueDate/);
});

test('large numbers near MAX_SAFE_INTEGER', () => {
  const big = Number.MAX_SAFE_INTEGER - 1000;
  assert.deepEqual(calculateBalance(big, 1000), { outstanding: big - 1000, credit: 0 });
  const r = allocatePayment(big, [{ id: 'a', amount: big }]);
  assert.equal(r.remainingCredit, 0);
  assert.equal(r.allocations[0].paid, big);
});

test('applyCredit and allocateWithCredit', () => {
  const dues = [{ id: 'a', amount: 30000 }];
  assert.equal(applyCredit(30000, dues).remainingCredit, 0);
  const r = allocateWithCredit(10000, dues, 20000);
  assert.equal(r.totalPaid, 30000);
  assert.equal(r.appliedCredit, 20000);
  assert.throws(() => allocateWithCredit(0, dues, -5), /existingCredit/);
});
