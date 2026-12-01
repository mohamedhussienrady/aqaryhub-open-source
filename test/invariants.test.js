// Tests: financial invariants — properties that must hold for every input,
// checked over fixed, deterministic case lists (no randomness, so runs
// are reproducible). If any invariant fails, the implementation is wrong,
// not the test.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addAmounts, subtractAmounts, multiplyAmount, splitAmount,
  parseMajorStringToMinor, toMajorString,
} from '../src/money.js';
import { allocatePayment, sortDuesFIFO } from '../src/allocation.js';
import { calculateBalance } from '../src/balance.js';
import { monthlyFee, prorataFee } from '../src/fees.js';
import { calculatePenalty, daysLate } from '../src/penalties.js';
import { budgetVariance } from '../src/budget.js';
import { ageingReport, buildStatement } from '../src/reporting.js';
import { reconcile } from '../src/reconciliation.js';
import { calculateBalance as legacyBalance, allocatePayment as legacyAllocate } from '../src/finance.js';

const DUE_SETS = [
  [],
  [{ id: 'a', amount: 50000 }],
  [{ id: 'a', amount: 50000 }, { id: 'b', amount: 30000 }, { id: 'c', amount: 20000 }],
  [{ id: 'a', amount: 0 }, { id: 'b', amount: 1 }, { id: 'c', amount: 999999 }],
  [
    { id: 'dec', amount: 40000, dueDate: '2026-12-01' },
    { id: 'oct', amount: 40000, dueDate: '2026-10-01' },
    { id: 'nov', amount: 40000, dueDate: '2026-11-01' },
    { id: 'undated', amount: 40000 },
  ],
];
const PAYMENTS = [0, 1, 9999, 30000, 50000, 100000, 120000, 250000];

test('invariant: allocation conserves money (paid + outstanding + credit = max(dues, payment))', () => {
  for (const dues of DUE_SETS) {
    const totalDues = dues.reduce((s, d) => s + d.amount, 0);
    for (const payment of PAYMENTS) {
      const r = allocatePayment(payment, dues);
      const paid = r.allocations.reduce((s, a) => s + a.paid, 0);
      const outstanding = r.allocations.reduce((s, a) => s + a.outstanding, 0);
      // paid + outstanding always equals total dues; credit is only the
      // excess of the payment over the dues, so the three sum to whichever
      // of (dues, payment) is larger — never dues + payment.
      assert.equal(paid + outstanding + r.remainingCredit, Math.max(totalDues, payment));
      assert.equal(paid, r.totalPaid);
      assert.equal(outstanding, r.totalOutstanding);
      assert.equal(r.remainingCredit, Math.max(0, payment - totalDues));
      assert.equal(paid, Math.min(payment, totalDues));
      for (const a of r.allocations) {
        assert.equal(a.paid + a.outstanding, a.amount);
        assert.equal(a.fullyPaid, a.paid === a.amount);
        assert.ok(a.paid >= 0 && a.outstanding >= 0);
      }
      // Balance view agrees with the allocation view.
      const bal = calculateBalance(totalDues, payment);
      assert.equal(bal.outstanding, outstanding);
      assert.equal(bal.credit, r.remainingCredit);
    }
  }
});

test('invariant: FIFO order is by dueDate for every input permutation', () => {
  const dues = [
    { id: 'dec', amount: 100, dueDate: '2026-12-01' },
    { id: 'oct', amount: 100, dueDate: '2026-10-01' },
    { id: 'nov', amount: 100, dueDate: '2026-11-01' },
    { id: 'undated', amount: 100 },
  ];
  const expected = ['oct', 'nov', 'dec', 'undated'];
  // All 24 permutations of the 4 dues, generated deterministically.
  const permutations = [];
  const permute = (arr, prefix = []) => {
    if (arr.length === 0) permutations.push(prefix);
    else for (let i = 0; i < arr.length; i++) permute([...arr.slice(0, i), ...arr.slice(i + 1)], [...prefix, arr[i]]);
  };
  permute(dues);
  assert.equal(permutations.length, 24);
  for (const p of permutations) {
    assert.deepEqual(sortDuesFIFO(p).map((d) => d.id), expected);
    // And a payment of exactly one due always pays the oldest due in full.
    assert.equal(allocatePayment(100, p).allocations[0].id, 'oct');
  }
});

test('invariant: money add/subtract round-trips; parse/toMajorString round-trips', () => {
  const pairs = [[0, 0], [1, 2], [50000, 25000], [999999, 1], [123456, 654321], [1000000, 1000000]];
  for (const [a, b] of pairs) {
    assert.equal(subtractAmounts(addAmounts(a, b), b), a);
    assert.equal(addAmounts(subtractAmounts(a, b), b), a);
  }
  const decimals = ['0', '0.00', '1', '500.25', '0.01', '999999.99', '1000000.00'];
  for (const s of decimals) {
    assert.equal(toMajorString(parseMajorStringToMinor(s)), s.includes('.') ? s : `${s}.00`);
    assert.equal(parseMajorStringToMinor(toMajorString(parseMajorStringToMinor(s))), parseMajorStringToMinor(s));
  }
  assert.equal(toMajorString(parseMajorStringToMinor('100', 'JPY'), 'JPY'), '100');
  assert.equal(toMajorString(parseMajorStringToMinor('1.234', 'KWD'), 'KWD'), '1.234');
  assert.equal(toMajorString(parseMajorStringToMinor('-5.25')), '-5.25');
});

test('invariant: splitAmount always sums exactly; multiply is exact', () => {
  const cases = [[100, 3], [101, 3], [99, 3], [7, 2], [0, 5], [100000, 7], [-100, 3], [-7, 2]];
  for (const [amount, parts] of cases) {
    const shares = splitAmount(amount, parts);
    assert.equal(shares.length, parts);
    assert.equal(shares.reduce((a, b) => a + b, 0), amount);
    assert.ok(Math.max(...shares) - Math.min(...shares) <= 1, 'shares differ by at most 1');
  }
  // multiplyAmount(amount, n, d) * d is within one unit of amount * n.
  for (const amount of [100, 333, 10000, 99999]) {
    for (const [n, d] of [[1, 3], [2, 3], [1, 7], [5, 8]]) {
      const q = multiplyAmount(amount, n, d, 'half-up');
      assert.ok(Math.abs(q * d - amount * n) < d, `multiply rounding bound: ${amount}*${n}/${d}`);
    }
  }
});

test('invariant: penalty is zero inside grace, never exceeds the cap', () => {
  const cases = [
    { outstanding: 100000, dueDate: '2026-12-01', asOfDate: '2026-12-20', graceDays: 5, type: 'percent', rateBps: 500, capAmount: 2000 },
    { outstanding: 100000, dueDate: '2026-12-01', asOfDate: '2026-12-20', graceDays: 0, type: 'per-day', perDayAmount: 1000, capAmount: 5000 },
    { outstanding: 100000, dueDate: '2026-12-01', asOfDate: '2026-12-20', graceDays: 0, type: 'percent-per-day', rateBps: 1000, capAmount: 3000 },
    { outstanding: 100000, dueDate: '2026-12-01', asOfDate: '2026-12-20', graceDays: 0, type: 'fixed', fixedAmount: 99999, capAmount: 100 },
  ];
  for (const c of cases) {
    const r = calculatePenalty(c);
    assert.ok(r.penalty <= c.capAmount, `penalty ${r.penalty} exceeds cap ${c.capAmount}`);
    assert.ok(r.penalty >= 0);
    assert.equal(r.daysLate, daysLate(c.dueDate, c.asOfDate, c.graceDays));
  }
  // Inside the grace period the penalty is always zero, for every type.
  for (const type of ['fixed', 'percent', 'per-day', 'percent-per-day']) {
    const r = calculatePenalty({ outstanding: 100000, dueDate: '2026-12-01', asOfDate: '2026-12-05', graceDays: 10, type, rateBps: 9999, fixedAmount: 99999, perDayAmount: 99999 });
    assert.equal(r.penalty, 0);
    assert.equal(r.daysLate, 0);
  }
  // Without a cap, per-day penalty grows linearly with late days.
  const p1 = calculatePenalty({ outstanding: 1000, dueDate: '2026-12-01', asOfDate: '2026-12-11', type: 'per-day', perDayAmount: 100 });
  const p2 = calculatePenalty({ outstanding: 1000, dueDate: '2026-12-01', asOfDate: '2026-12-21', type: 'per-day', perDayAmount: 100 });
  assert.equal(p1.penalty, 1000);
  assert.equal(p2.penalty, 2000);
});

test('invariant: pro-rata fee for a full month equals the monthly fee', () => {
  for (const [year, month, dim] of [[2026, 1, 31], [2026, 2, 28], [2024, 2, 29], [2026, 4, 30]]) {
    const fee = monthlyFee({ baseFee: 40000, perSquareMetre: 100, areaSqm: 82.5, fixedExtras: 5000 });
    assert.equal(prorataFee(fee, dim, year, month), fee);
    assert.equal(prorataFee(fee, 0, year, month), 0);
    // Occupying the whole month in two halves sums to (at most) the full fee
    // within one minor unit of rounding.
    const half = Math.floor(dim / 2);
    const sum = prorataFee(fee, half, year, month) + prorataFee(fee, dim - half, year, month);
    assert.ok(Math.abs(sum - fee) <= 1, `pro-rata halves sum to full fee (${sum} vs ${fee})`);
  }
});

test('invariant: budget variance and statement identities hold', () => {
  for (const [budget, actual] of [[0, 0], [100000, 120000], [100000, 90000], [100000, 100000], [0, 5000], [1, 0]]) {
    const v = budgetVariance(budget, actual);
    assert.equal(v.variance, actual - budget);
    assert.equal(v.overBudget, actual > budget);
    assert.equal(v.underBudget, actual < budget);
    assert.equal(v.onBudget, actual === budget);
    if (budget > 0) assert.equal(v.varianceBps, Math.round(((actual - budget) * 10000) / budget));
    else assert.equal(v.varianceBps, actual === 0 ? 0 : null);
  }
  const s = buildStatement({
    openingBalance: 100000,
    dues: [{ amount: 60000 }, { amount: 40000 }],
    payments: [{ amount: 70000 }],
    expenses: [{ amount: 10000, category: 'cleaning' }, { amount: 5000, category: 'repairs' }],
  });
  assert.equal(s.closingBalance, s.openingBalance + s.totalPayments - s.totalExpenses);
  assert.equal(s.outstanding, Math.max(0, s.totalDues - s.totalPayments));
});

test('invariant: ageing buckets sum to the total outstanding', () => {
  const dues = [
    { id: 'a', amount: 10000, dueDate: '2026-12-10', paid: 2000 },
    { id: 'b', amount: 20000, dueDate: '2026-10-01', paid: 0 },
    { id: 'c', amount: 30000, dueDate: '2026-08-01', paid: 30000 },
    { id: 'd', amount: 40000 },
  ];
  for (const asOf of ['2026-12-15', '2026-09-01', '2027-06-01']) {
    const r = ageingReport(dues, asOf);
    const bucketSum = Object.values(r.buckets).reduce((a, b) => a + b, 0);
    assert.equal(bucketSum, r.totalOutstanding);
    assert.equal(r.lines.reduce((a, l) => a + l.outstanding, 0), r.totalOutstanding);
  }
});

test('invariant: reconciliation discrepancy equals unmatched actual minus unmatched expected', () => {
  const cases = [
    { expected: [{ id: 'a', amount: 100 }], actual: [{ id: 'a', amount: 100 }] },
    { expected: [{ id: 'a', amount: 100 }], actual: [] },
    { expected: [], actual: [{ id: 'b', amount: 50 }] },
    {
      expected: [{ id: 'a', amount: 100, date: '2026-12-02' }, { id: 'b', amount: 200, date: '2026-12-03' }],
      actual: [{ id: 'a', amount: 100, date: '2026-12-02' }, { id: 'c', amount: 70, date: '2026-12-04' }],
    },
  ];
  for (const c of cases) {
    const r = reconcile(c);
    const unmatchedActual = r.unmatchedActual.reduce((s, x) => s + x.amount, 0);
    const unmatchedExpected = r.unmatchedExpected.reduce((s, x) => s + x.amount, 0);
    assert.equal(r.discrepancy, unmatchedActual - unmatchedExpected);
    assert.equal(r.discrepancy, r.actualTotal - r.expectedTotal);
    assert.equal(r.isBalanced, r.unmatchedActual.length === 0 && r.unmatchedExpected.length === 0 && r.discrepancy === 0);
  }
});

test('backward compatibility: original finance.js API keeps its signatures and shapes', () => {
  // Original calculateBalance(totalDues, totalPayments) -> { outstanding, credit }.
  assert.deepEqual(Object.keys(legacyBalance(100, 40)), ['outstanding', 'credit']);
  assert.deepEqual(legacyBalance(100, 40), { outstanding: 60, credit: 0 });
  assert.deepEqual(legacyBalance(40, 100), { outstanding: 0, credit: 60 });
  assert.deepEqual(legacyBalance(0, 0), { outstanding: 0, credit: 0 });
  // Original allocatePayment(payment, dues) -> { allocations, remainingCredit },
  // each allocation carrying the original due fields plus paid / outstanding.
  // Undated dues keep the original input-order allocation.
  const dues = [{ id: 'b', amount: 50 }, { id: 'a', amount: 50 }];
  const r = legacyAllocate(60, dues);
  assert.equal(r.remainingCredit, 0);
  assert.deepEqual(r.allocations.map((a) => a.id), ['b', 'a']); // input order, as in the original
  assert.deepEqual(r.allocations.map((a) => a.paid), [50, 10]);
  assert.deepEqual(r.allocations.map((a) => a.outstanding), [0, 40]);
  assert.equal(r.allocations[0].amount, 50);
  // New additive fields must not change the original values.
  assert.equal(r.allocations[0].paid + r.allocations[0].outstanding, 50);
});
