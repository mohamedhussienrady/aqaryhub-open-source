// Tests: fees.js + penalties.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { monthlyFee, prorataFee, feeForMonths, buildDue, totalDues } from '../src/fees.js';
import { calculatePenalty, daysLate, PENALTY_TYPES } from '../src/penalties.js';

test('monthlyFee: base, per-sqm, fractional area, extras', () => {
  assert.equal(monthlyFee({ baseFee: 50000 }), 50000);
  assert.equal(monthlyFee({ baseFee: 20000, perSquareMetre: 100, areaSqm: 100 }), 30000);
  assert.equal(monthlyFee({ baseFee: 20000, perSquareMetre: 100, areaSqm: 82.5 }), 28250);
  assert.equal(monthlyFee({ baseFee: 10000, fixedExtras: 5000 }), 15000);
  assert.throws(() => monthlyFee({ baseFee: -1 }), /baseFee/);
  assert.throws(() => monthlyFee({ baseFee: 100, areaSqm: 82.55 }), /decimal place/);
  assert.throws(() => monthlyFee({ baseFee: 100, areaSqm: -1 }), /areaSqm/);
  assert.throws(() => monthlyFee({ baseFee: 100, areaSqm: 'big' }), /areaSqm/);
  assert.throws(() => monthlyFee({}), /baseFee/);
});

test('prorataFee and feeForMonths', () => {
  assert.equal(prorataFee(30000, 15, 2026, 12), 14516); // 30000*15/31 = 14516.13 -> 14516
  assert.equal(prorataFee(30000, 31, 2026, 12), 30000);
  assert.equal(prorataFee(30000, 0, 2026, 12), 0);
  assert.equal(prorataFee(29000, 14, 2024, 2), 14000); // 29000*14/29 exactly
  assert.throws(() => prorataFee(30000, 32, 2026, 12), /exceeds/);
  assert.equal(feeForMonths(50000, 3), 150000);
  assert.equal(feeForMonths(50000, 0), 0);
  assert.throws(() => feeForMonths(50000, -1), /months/);
});

test('buildDue validates shape', () => {
  assert.deepEqual(buildDue({ id: 'd1', unitId: '101', period: '2026-12', amount: 50000, dueDate: '2026-12-05' }),
    { id: 'd1', unitId: '101', period: '2026-12', amount: 50000, dueDate: '2026-12-05' });
  assert.throws(() => buildDue({ id: '', unitId: '101', period: '2026-12', amount: 1 }), /id/);
  assert.throws(() => buildDue({ id: 'd', unitId: '101', period: '2026-13', amount: 1 }), /period/);
  assert.throws(() => buildDue({ id: 'd', unitId: '101', period: '2026-12', amount: -1 }), /amount/);
  assert.equal(totalDues([{ amount: 1 }, { amount: 2 }]), 3);
  assert.throws(() => totalDues('x'), /array/);
});

test('daysLate respects grace period', () => {
  assert.equal(daysLate('2026-12-01', '2026-12-01'), 0);
  assert.equal(daysLate('2026-12-01', '2026-12-11'), 10);
  assert.equal(daysLate('2026-12-01', '2026-12-11', 5), 5);
  assert.equal(daysLate('2026-12-01', '2026-12-03', 5), 0);
  assert.equal(daysLate('2026-12-10', '2026-12-01'), 0); // not yet due
  assert.throws(() => daysLate('2026-12-01', '2026-12-11', -1), /graceDays/);
});

test('calculatePenalty: all four types', () => {
  const base = { outstanding: 100000, dueDate: '2026-12-01', asOfDate: '2026-12-11' }; // 10 days late
  assert.equal(calculatePenalty({ ...base, type: 'percent', rateBps: 500 }).penalty, 5000);
  assert.equal(calculatePenalty({ ...base, type: 'fixed', fixedAmount: 2000 }).penalty, 2000);
  assert.equal(calculatePenalty({ ...base, type: 'per-day', perDayAmount: 100 }).penalty, 1000);
  assert.equal(calculatePenalty({ ...base, type: 'percent-per-day', rateBps: 100 }).penalty, 10000);
  // No penalty when not late, zero outstanding, or within grace.
  assert.equal(calculatePenalty({ ...base, asOfDate: '2026-12-01', type: 'percent', rateBps: 500 }).penalty, 0);
  assert.equal(calculatePenalty({ ...base, outstanding: 0, type: 'fixed', fixedAmount: 999 }).penalty, 0);
  assert.equal(calculatePenalty({ ...base, graceDays: 10, type: 'fixed', fixedAmount: 999 }).penalty, 0);
});

test('calculatePenalty: cap and maxDays', () => {
  const base = { outstanding: 100000, dueDate: '2026-12-01', asOfDate: '2026-12-31' }; // 30 days
  const capped = calculatePenalty({ ...base, type: 'per-day', perDayAmount: 1000, capAmount: 5000 });
  assert.equal(capped.penalty, 5000);
  assert.equal(capped.capped, true);
  assert.equal(calculatePenalty({ ...base, type: 'per-day', perDayAmount: 1000, maxDays: 5 }).penalty, 5000);
  assert.equal(calculatePenalty({ ...base, type: 'per-day', perDayAmount: 1000, maxDays: 5 }).daysLate, 5);
  assert.throws(() => calculatePenalty({ ...base, type: 'mystery' }), /penalty type/);
  assert.throws(() => calculatePenalty({ ...base, type: 'percent', rateBps: -1 }), /rateBps/);
  assert.ok(PENALTY_TYPES.includes('fixed'));
});
