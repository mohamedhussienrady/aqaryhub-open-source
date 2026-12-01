// Tests: branch coverage for the defensive / edge branches in every module.
// Each test targets a branch the first coverage run did not exercise; none
// of these is tautological — each asserts real, specified behaviour.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addAmounts, subtractAmounts, sumAmounts, multiplyAmount, percentOf, splitAmount,
  compareAmounts, parseMajorStringToMinor, toMajorString, formatMinorUnits,
  minorUnitsPerMajor, assertPositiveAmount, divideBigIntRounded, ROUNDING,
} from '../src/money.js';
import { calculateBalance, balanceFromLists, unitBalance, isSettled } from '../src/balance.js';
import { allocatePayment, applyCredit, allocateWithCredit, sortDuesFIFO } from '../src/allocation.js';
import { monthlyFee, prorataFee, feeForMonths, buildDue, totalDues } from '../src/fees.js';
import { daysLate, calculatePenalty, PENALTY_TYPES } from '../src/penalties.js';
import {
  validateCategory, validateExpense, totalsByCategory, totalsByPeriod,
  totalExpenses, filterExpenses,
} from '../src/expenses.js';
import { budgetVariance, budgetSummary } from '../src/budget.js';
import { buildStatement, ageingReport, summaryReport } from '../src/reporting.js';
import { validateTransaction, assertTransaction, validateDue, validatePayment } from '../src/validation.js';
import { reconcile } from '../src/reconciliation.js';
import {
  isLeapYear, daysInMonth, toUTCDate, isValidDateInput, daysBetween, addDays,
  periodKey, parsePeriodKey, monthStart, monthEnd, addMonths, nextPeriod,
  previousPeriod, periodRange, dueDateForPeriod, isDateInPeriod, isoDate,
} from '../src/periods.js';
import { t, getStrings, direction, resolveLocale, formatMoneyLocalized, monthName } from '../src/i18n.js';

const MAX = Number.MAX_SAFE_INTEGER;

// ---- money.js -----------------------------------------------------------
test('money: divideBigIntRounded — every rounding mode, incl. negatives and ties', () => {
  assert.equal(divideBigIntRounded(7n, 2n, 'half-up'), 4n);
  assert.equal(divideBigIntRounded(7n, 2n, 'floor'), 3n);
  assert.equal(divideBigIntRounded(7n, 2n, 'ceil'), 4n);
  assert.equal(divideBigIntRounded(7n, 2n, 'trunc'), 3n);
  assert.equal(divideBigIntRounded(5n, 2n, 'half-even'), 2n); // 2.5 -> 2 (even)
  assert.equal(divideBigIntRounded(7n, 2n, 'half-even'), 4n); // 3.5 -> 4 (even)
  assert.equal(divideBigIntRounded(-7n, 2n, 'ceil'), -3n);
  assert.equal(divideBigIntRounded(-7n, 2n, 'floor'), -4n);
  assert.equal(divideBigIntRounded(-7n, 2n, 'trunc'), -3n);
  assert.equal(divideBigIntRounded(-7n, 2n, 'half-up'), -4n);
  assert.equal(divideBigIntRounded(-5n, 2n, 'half-even'), -2n); // -2.5 -> -2 (even)
  assert.equal(divideBigIntRounded(6n, 3n, 'half-up'), 2n); // exact: no rounding
  assert.equal(divideBigIntRounded(6n, 3n, 'floor'), 2n);
  assert.throws(() => divideBigIntRounded(7, 2n), /BigInt/);
  assert.throws(() => divideBigIntRounded(7n, 0n), /Denominator/);
  assert.throws(() => divideBigIntRounded(7n, -2n), /Denominator/);
  assert.throws(() => divideBigIntRounded(7n, 2n, 'bogus'), /rounding/);
});

test('money: currency table, assertPositive, add/subtract overflow, compare', () => {
  assert.equal(minorUnitsPerMajor('XXX'), 100); // valid code, not in table -> default 100
  assert.equal(minorUnitsPerMajor('JPY'), 1);
  assert.throws(() => minorUnitsPerMajor('egp'), /currency/);
  assert.equal(assertPositiveAmount(5), 5);
  assert.throws(() => assertPositiveAmount(0), /> 0/);
  assert.throws(() => assertPositiveAmount(-1), /> 0/);
  assert.throws(() => subtractAmounts(-MAX, 1), /safe-integer/);
  assert.throws(() => sumAmounts('x'), /array/);
  assert.throws(() => sumAmounts([1, 1.5]), /safe integer/);
  assert.equal(compareAmounts(1, 2), -1);
  assert.equal(compareAmounts(2, 1), 1);
  assert.equal(compareAmounts(5, 5), 0);
  assert.equal(percentOf(10000, 5), 500);
  assert.equal(percentOf(10000, 1, 3), 3333);
  assert.equal(multiplyAmount(-100, 2, 1), -200);
  assert.equal(multiplyAmount(101, 1, 2, 'floor'), 50);
  assert.equal(multiplyAmount(101, 1, 2, 'ceil'), 51);
  assert.equal(multiplyAmount(101, 1, 2, 'trunc'), 50);
  assert.equal(multiplyAmount(105, 1, 2, 'half-even'), 52);
  assert.equal(multiplyAmount(115, 1, 2, 'half-even'), 58);
  assert.throws(() => multiplyAmount(100, 1, 0), /denominator/);
  assert.throws(() => multiplyAmount(100, 1.5, 1), /numerator/);
  assert.equal(ROUNDING.HALF_UP, 'half-up');
});

test('money: splitAmount — negative amounts and edge cases', () => {
  assert.deepEqual(splitAmount(-7, 3), [-3, -2, -2]);
  assert.equal(splitAmount(-7, 3).reduce((a, b) => a + b, 0), -7);
  assert.deepEqual(splitAmount(0, 3), [0, 0, 0]);
  assert.deepEqual(splitAmount(10, 1), [10]);
  assert.throws(() => splitAmount(10, 0), /parts/);
  assert.throws(() => splitAmount(10, -2), /parts/);
});

test('money: parse/toMajorString round-trips incl. JPY/KWD/negative/overflow', () => {
  assert.equal(parseMajorStringToMinor(500.25), 50025); // number input
  assert.equal(parseMajorStringToMinor('100', 'JPY'), 100);
  assert.throws(() => parseMajorStringToMinor('100.5', 'JPY'), /decimal places/);
  assert.equal(parseMajorStringToMinor('1.234', 'KWD'), 1234);
  assert.equal(parseMajorStringToMinor('-5.25'), -525);
  assert.throws(() => parseMajorStringToMinor('1.234'), /decimal places/);
  assert.throws(() => parseMajorStringToMinor('abc'), /Invalid decimal/);
  assert.throws(() => parseMajorStringToMinor(Infinity), /Invalid amount/);
  assert.throws(() => parseMajorStringToMinor('99999999999999999999'), /safe-integer/);
  assert.equal(toMajorString(-5250), '-52.50');
  assert.equal(toMajorString(100, 'JPY'), '100');
  assert.equal(toMajorString(1234, 'KWD'), '1.234');
  assert.throws(() => formatMinorUnits(100, 'egp'), /currency/);
  assert.throws(() => formatMinorUnits(1.5), /Invalid amount/);
  assert.equal(addAmounts(0, 0), 0);
});

// ---- balance.js ---------------------------------------------------------
test('balance: balanceFromLists / unitBalance / isSettled edge branches', () => {
  assert.deepEqual(balanceFromLists([], []), { totalDues: 0, totalPayments: 0, outstanding: 0, credit: 0 });
  assert.throws(() => balanceFromLists([], 'x'), /array/);
  assert.throws(() => balanceFromLists([null], []), /object/);
  assert.throws(() => balanceFromLists([], [null]), /object/);
  assert.throws(() => balanceFromLists([], [{ amount: -1 }]), /amount/);
  assert.throws(() => unitBalance(101, [], []), /unitId/);
  assert.deepEqual(unitBalance('999', [{ unitId: '101', amount: 1 }], []), { unitId: '999', totalDues: 0, totalPayments: 0, outstanding: 0, credit: 0 });
  assert.equal(isSettled({ outstanding: 0, credit: 5 }), false);
  assert.equal(isSettled({ outstanding: 5, credit: 0 }), false);
  assert.throws(() => isSettled(null), /object/);
  assert.throws(() => isSettled({ outstanding: 1.5, credit: 0 }), /Invalid/);
  assert.throws(() => isSettled({ outstanding: 0 }), /credit/);
  assert.deepEqual(calculateBalance(0, 700), { outstanding: 0, credit: 700 });
});

// ---- allocation.js: stable FIFO -----------------------------------------
test('allocation: same-date and undated dues keep input order (stable FIFO)', () => {
  assert.deepEqual(
    sortDuesFIFO([{ id: 'z', amount: 1, dueDate: '2026-12-01' }, { id: 'a', amount: 1, dueDate: '2026-12-01' }]).map((d) => d.id),
    ['z', 'a'],
  );
  assert.deepEqual(
    sortDuesFIFO([{ id: 'z', amount: 1 }, { id: 'a', amount: 1 }]).map((d) => d.id),
    ['z', 'a'],
  );
  assert.deepEqual(
    sortDuesFIFO([{ id: 'u1', amount: 1 }, { id: 'd1', amount: 1, dueDate: '2026-01-01' }, { id: 'u2', amount: 1 }]).map((d) => d.id),
    ['d1', 'u1', 'u2'],
  );
  assert.throws(() => sortDuesFIFO('x'), /array/);
  const r = allocatePayment(50, [{ id: 'z', amount: 50, dueDate: '2026-12-01' }, { id: 'a', amount: 50, dueDate: '2026-12-01' }]);
  assert.deepEqual(r.allocations.map((a) => a.id), ['z', 'a']);
  assert.equal(r.allocations[0].paid, 50);
  assert.equal(applyCredit(0, [{ id: 'a', amount: 10 }]).remainingCredit, 0);
  assert.throws(() => allocateWithCredit(MAX, [], MAX), /Invalid/);
});

// ---- fees.js ------------------------------------------------------------
test('fees: monthlyFee validation and fractional-area branches', () => {
  assert.equal(monthlyFee({ baseFee: 0, perSquareMetre: 0, areaSqm: 0, fixedExtras: 0 }), 0);
  assert.equal(monthlyFee({ baseFee: 100, perSquareMetre: 10, areaSqm: 50 }), 600);
  assert.equal(monthlyFee({ baseFee: 0, perSquareMetre: 101, areaSqm: 82.5 }), 8333); // 101*82.5 = 8332.5 -> half-up
  assert.equal(monthlyFee({ baseFee: 0, perSquareMetre: 100, areaSqm: 0.7 }), 70);
  assert.throws(() => monthlyFee({ baseFee: -1 }), /baseFee/);
  assert.throws(() => monthlyFee({ baseFee: 0, perSquareMetre: -1 }), /perSquareMetre/);
  assert.throws(() => monthlyFee({ baseFee: 0, fixedExtras: -1 }), /fixedExtras/);
  assert.throws(() => monthlyFee({ baseFee: 0, areaSqm: Number.NaN }), /areaSqm/);
  assert.throws(() => monthlyFee({ baseFee: 0, areaSqm: -1 }), /areaSqm/);
  assert.throws(() => monthlyFee({ baseFee: 0, areaSqm: '82' }), /areaSqm/);
  assert.throws(() => monthlyFee({ baseFee: 0, perSquareMetre: 10, areaSqm: 82.55 }), /decimal place/);
});

test('fees: prorata / feeForMonths / buildDue / totalDues branches', () => {
  assert.equal(prorataFee(30000, 0, 2026, 2), 0);
  assert.equal(prorataFee(28000, 28, 2026, 2), 28000); // full month
  assert.equal(prorataFee(30000, 15, 2026, 2), 16071); // 30000*15/28
  assert.throws(() => prorataFee(30000, 29, 2026, 2), /exceeds/);
  assert.throws(() => prorataFee(30000, -1, 2026, 2), /daysOccupied/);
  assert.throws(() => prorataFee(30000, 1, 2026, 13), /month/);
  assert.equal(feeForMonths(1000, 0), 0);
  assert.throws(() => feeForMonths(1000, -1), /months/);
  assert.throws(() => feeForMonths(MAX, 2), /safe-integer/);
  assert.throws(() => buildDue({ id: '', unitId: '101', period: '2026-12', amount: 1 }), /id/);
  assert.throws(() => buildDue({ id: 'd', unitId: '', period: '2026-12', amount: 1 }), /unitId/);
  assert.throws(() => buildDue({ id: 'd', unitId: '101', period: '2026-13', amount: 1 }), /period/);
  assert.throws(() => buildDue({ id: 'd', unitId: '101', period: '2026-12', amount: -1 }), /amount/);
  const noDate = buildDue({ id: 'd', unitId: '101', period: '2026-12', amount: 1, dueDate: null });
  assert.equal('dueDate' in noDate, false);
  assert.equal(buildDue({ id: 'd', unitId: '101', period: '2026-12', amount: 1, dueDate: '2026-12-05T10:00:00Z' }).dueDate, '2026-12-05');
  assert.throws(() => buildDue({ id: 'd', unitId: '101', period: '2026-12', amount: 1, dueDate: 'bogus' }), /dueDate/);
  assert.throws(() => totalDues('x'), /array/);
  assert.equal(totalDues([]), 0);
  assert.throws(() => totalDues([{ amount: -1 }]), /amount/);
  assert.throws(() => totalDues([{ amount: MAX - 1 }, { amount: 5 }]), /safe-integer/);
});

// ---- penalties.js -------------------------------------------------------
test('penalties: grace, maxDays, cap and per-day overflow branches', () => {
  assert.equal(PENALTY_TYPES.length, 4);
  assert.equal(daysLate('2026-12-01', '2026-12-06', 5), 0); // grace covers exactly
  assert.equal(daysLate('2026-12-10', '2026-12-01'), 0); // not yet due
  assert.throws(() => daysLate('2026-12-01', '2026-12-02', -1), /graceDays/);
  assert.throws(() => daysLate('bogus', '2026-12-02'), /dueDate/);
  const base = { outstanding: 100000, dueDate: '2026-12-01', asOfDate: '2026-12-11' }; // 10 days late
  assert.equal(calculatePenalty({ ...base, type: 'percent-per-day', rateBps: 500 }).penalty, 50000); // 5% x 10 days = 50%
  assert.equal(calculatePenalty({ ...base, type: 'percent', rateBps: 500, maxDays: 0 }).penalty, 0);
  assert.equal(calculatePenalty({ ...base, type: 'percent', rateBps: 500, maxDays: 0 }).daysLate, 0);
  assert.equal(calculatePenalty({ ...base, outstanding: 0, type: 'fixed', fixedAmount: 1000 }).penalty, 0);
  assert.equal(calculatePenalty({ ...base, type: 'fixed', fixedAmount: 1000, capAmount: 0 }).penalty, 0);
  assert.equal(calculatePenalty({ ...base, type: 'fixed', fixedAmount: 1000, capAmount: 0 }).capped, true);
  assert.equal(calculatePenalty({ ...base, type: 'fixed', fixedAmount: 1000 }).capped, false);
  assert.equal(calculatePenalty({ ...base, type: 'fixed', fixedAmount: 1000, capAmount: 5000 }).capped, false);
  assert.throws(() => calculatePenalty({ ...base, type: 'bogus' }), /penalty type/);
  assert.throws(() => calculatePenalty({ ...base, rateBps: -1 }), /rateBps/);
  assert.throws(() => calculatePenalty({ ...base, fixedAmount: -1 }), /fixedAmount/);
  assert.throws(() => calculatePenalty({ ...base, perDayAmount: -1 }), /perDayAmount/);
  assert.throws(() => calculatePenalty({ ...base, capAmount: -1 }), /capAmount/);
  assert.throws(() => calculatePenalty({ ...base, maxDays: -1 }), /maxDays/);
  assert.throws(() => calculatePenalty({ ...base, type: 'per-day', perDayAmount: MAX }), /safe-integer/);
});

// ---- expenses.js --------------------------------------------------------
test('expenses: validateCategory / validateExpense / undated / filter edges', () => {
  assert.equal(validateCategory('cleaning'), 'cleaning');
  assert.throws(() => validateCategory(5), /category/);
  assert.throws(() => validateCategory(''), /category/);
  assert.deepEqual(totalsByCategory([{ amount: 1, category: 'cleaning', date: null }]), {
    byCategory: { maintenance: 0, cleaning: 1, security: 0, utilities: 0, elevator: 0, gardening: 0, administration: 0, insurance: 0, repairs: 0, other: 0 },
    grandTotal: 1,
  });
  assert.equal(totalsByCategory([]).grandTotal, 0);
  assert.throws(() => totalsByCategory('x'), /array/);
  assert.throws(() => validateExpense(null), /object/);
  assert.throws(() => validateExpense([1]), /object/);
  assert.deepEqual(totalsByPeriod([{ amount: 100, category: 'other' }]), { undated: 100 });
  assert.throws(() => totalsByPeriod('x'), /array/);
  assert.throws(() => totalsByCategory([{ amount: MAX - 1, category: 'cleaning' }, { amount: 5, category: 'cleaning' }]), /safe-integer/);
  const list = [
    { amount: 100, category: 'cleaning', date: '2026-12-01' },
    { amount: 200, category: 'cleaning' }, // undated
  ];
  assert.equal(filterExpenses(list).length, 2); // no filter -> all
  assert.equal(filterExpenses(list, { period: '2026-12' }).length, 1); // undated excluded
  assert.equal(filterExpenses(list, { from: '2026-12-01' }).length, 1); // undated excluded
  assert.equal(filterExpenses(list, { to: '2026-12-31' }).length, 1); // undated excluded
  assert.equal(filterExpenses(list, { from: '2026-12-01', to: '2026-12-01' }).length, 1); // boundaries inclusive
  assert.throws(() => filterExpenses('x'), /array/);
});

// ---- budget.js ----------------------------------------------------------
test('budget: negative actual, empty summary, missing actuals, bad shapes', () => {
  assert.throws(() => budgetVariance(100, -5), /actual/);
  assert.throws(() => budgetVariance(100, 1.5), /actual/);
  const empty = budgetSummary([], {});
  assert.deepEqual(empty.lines, []);
  assert.equal(empty.budget, 0);
  assert.equal(empty.actual, 0);
  assert.equal(empty.variance, 0);
  assert.equal(empty.varianceBps, 0);
  assert.equal(empty.onBudget, true);
  const missing = budgetSummary([{ category: 'cleaning', amount: 100 }], {});
  assert.equal(missing.lines[0].actual, 0); // absent actual defaults to 0
  assert.equal(missing.lines[0].underBudget, true);
  assert.throws(() => budgetSummary('x', {}), /array/);
  assert.throws(() => budgetSummary([], null), /object/);
  assert.throws(() => budgetSummary([null], {}), /object/);
  assert.throws(() => budgetSummary([{ category: 5, amount: 1 }], {}), /category/);
  assert.throws(() => budgetSummary([{ category: 'cleaning', amount: MAX }, { category: 'maintenance', amount: MAX }], {}), /safe-integer/);
});

// ---- reporting.js -------------------------------------------------------
test('reporting: buildStatement defaults and invalid inputs', () => {
  assert.deepEqual(buildStatement(), { period: null, openingBalance: 0, totalDues: 0, totalPayments: 0, totalExpenses: 0, outstanding: 0, closingBalance: 0 });
  assert.throws(() => buildStatement({ openingBalance: 1.5 }), /openingBalance/);
  assert.throws(() => buildStatement({ payments: 'x' }), /arrays/);
  assert.throws(() => buildStatement({ expenses: 'x' }), /arrays/);
  assert.throws(() => buildStatement({ dues: [{ amount: -1 }] }), /amount/);
  assert.throws(() => buildStatement({ payments: [{ amount: -1 }] }), /amount/);
  assert.throws(() => buildStatement({ openingBalance: MAX, payments: [{ amount: 1 }] }), /safe-integer/);
});

test('reporting: ageingReport bucket boundaries and undated / fully-paid dues', () => {
  const asOf = '2026-12-15';
  const dues = [
    { id: 'd30', amount: 100, dueDate: '2026-11-15' }, // 30 days -> 1-30
    { id: 'd31', amount: 100, dueDate: '2026-11-14' }, // 31 -> 31-60
    { id: 'd60', amount: 100, dueDate: '2026-10-16' }, // 60 -> 31-60
    { id: 'd61', amount: 100, dueDate: '2026-10-15' }, // 61 -> 61-90
    { id: 'd90', amount: 100, dueDate: '2026-09-16' }, // 90 -> 61-90
    { id: 'd91', amount: 100, dueDate: '2026-09-15' }, // 91 -> 90+
    { id: 'today', amount: 100, dueDate: '2026-12-15' }, // 0 days -> current
    { id: 'future', amount: 100, dueDate: '2026-12-20' }, // not due -> current
    { id: 'undated', amount: 100 }, // no date -> current, daysOverdue 0
    { id: 'paid', amount: 100, dueDate: '2026-08-01', paid: 100 }, // fully paid -> current, 0 outstanding
    { id: 'nopaid', amount: 100, dueDate: '2026-12-10' }, // no paid field -> defaults to 0
  ];
  const r = ageingReport(dues, asOf);
  assert.equal(r.buckets['1-30'], 200); // d30 + nopaid (5 days)
  assert.equal(r.buckets['31-60'], 200);
  assert.equal(r.buckets['61-90'], 200);
  assert.equal(r.buckets['90+'], 100);
  assert.equal(r.buckets.current, 300); // today + future + undated; paid contributes 0
  assert.equal(r.totalOutstanding, 1000);
  assert.equal(r.lines.find((l) => l.id === 'undated').daysOverdue, 0);
  assert.equal(r.lines.find((l) => l.id === 'undated').bucket, 'current');
  assert.equal(r.lines.find((l) => l.id === 'paid').outstanding, 0);
  assert.equal(r.asOf, '2026-12-15');
  assert.throws(() => ageingReport('x', asOf), /array/);
  assert.throws(() => ageingReport([{ amount: MAX - 1, dueDate: '2026-01-01' }, { amount: 5, dueDate: '2026-01-01' }], asOf), /safe-integer/);
});

test('reporting: summaryReport — dues without period, undated payments', () => {
  const r = summaryReport({
    dues: [{ amount: 50000 }, { amount: 10000, period: '2026-12' }],
    payments: [{ amount: 1000, date: '2026-11-05' }, { amount: 2000 }],
    expenses: [],
  });
  assert.equal(r.byPeriod['2026-12'].dues, 10000);
  assert.equal(r.byPeriod['2026-11'].payments, 1000); // period derived from date
  assert.equal(r.byPeriod.undated.payments, 2000); // neither period nor date
  assert.equal(r.byPeriod['2026-12'].payments, 0); // period exists from dues, no payment for it
  assert.equal(r.totalDues, 60000);
});

// ---- validation.js ------------------------------------------------------
test('validation: every field branch incl. period format (line 25)', () => {
  assert.deepEqual(validateTransaction([]), ['transaction must be an object']);
  assert.deepEqual(validateTransaction({ id: 'x', type: 'payment', amount: 100, currency: 'EGP', unitId: '101', period: '2026-12' }), []);
  const e = validateTransaction({ type: 'due', amount: 10.5, currency: 'egp', unitId: '' });
  assert.ok(e.some((x) => x.includes('id must be')), e.join('; '));
  assert.ok(e.some((x) => x.includes('safe integer')), e.join('; '));
  assert.ok(e.some((x) => x.includes('currency')), e.join('; '));
  assert.ok(e.some((x) => x.includes('unitId')), e.join('; '));
  assert.ok(validateTransaction({ id: 'x', type: 'due', amount: 1, date: 'bogus' }).some((x) => x.includes('valid date')));
  assert.ok(validateTransaction({ id: 'x', type: 'due', amount: 1, period: '2026-13' }).some((x) => x.includes('YYYY-MM')));
  assert.ok(validateTransaction({ id: 'x', type: 'due', amount: 1, period: 202612 }).some((x) => x.includes('YYYY-MM')));
  assert.ok(validateTransaction({ id: 'x', type: 'due', amount: 1, date: '2026-12-01', period: '2026-12' }).length === 0);
  assert.ok(validateDue({ amount: 100 }).some((x) => x.includes('id must be'))); // missing id
  assert.ok(validateDue({ id: 'd', amount: 100, date: '2026-12-01', period: '2026-11' }).some((x) => x.includes('does not match')));
  assert.ok(validatePayment({ amount: 100 }).some((x) => x.includes('id must be')));
  assert.deepEqual(validatePayment({ id: 'p', amount: 100, currency: 'USD' }), []);
  assert.deepEqual(validateTransaction({ id: 'x', type: 'adjustment', amount: 0 }), []);
  const validTx = { id: 'x', type: 'payment', amount: 100 };
  assert.equal(assertTransaction(validTx), validTx); // success path returns the same object
  assert.throws(() => assertTransaction({ id: 'x', type: 'payment', amount: -1 }), /Invalid transaction/);
});

// ---- reconciliation.js --------------------------------------------------
test('reconciliation: duplicates, undated keys, id-match amount difference', () => {
  assert.deepEqual(reconcile({}), { matched: [], unmatchedExpected: [], unmatchedActual: [], expectedTotal: 0, actualTotal: 0, discrepancy: 0, isBalanced: true });
  assert.throws(() => reconcile({ actual: 'x' }), /array/);
  assert.throws(() => reconcile({ expected: [{ amount: -1 }] }), /amount/);
  assert.throws(() => reconcile({ actual: [{ amount: 1.5 }] }), /amount/);
  // No id, no date, no unit: key is amount-only and still matches.
  assert.equal(reconcile({ expected: [{ amount: 100 }], actual: [{ amount: 100 }] }).matched.length, 1);
  // Two expected share amount+date+unit: both match distinct actuals.
  const dup = reconcile({
    expected: [{ amount: 100, date: '2026-12-02', unitId: '101' }, { amount: 100, date: '2026-12-02', unitId: '101' }],
    actual: [{ amount: 100, date: '2026-12-02', unitId: '101' }, { amount: 100, date: '2026-12-02', unitId: '101' }],
  });
  assert.equal(dup.matched.length, 2);
  assert.equal(dup.isBalanced, true);
  // Same id twice, one actual: second expected cannot reuse the actual.
  const dupId = reconcile({
    expected: [{ id: 'x', amount: 100, date: '2026-12-02', unitId: '101' }, { id: 'x', amount: 100, date: '2026-12-02', unitId: '101' }],
    actual: [{ id: 'x', amount: 100, date: '2026-12-02', unitId: '101' }],
  });
  assert.equal(dupId.matched.length, 1);
  assert.equal(dupId.unmatchedExpected.length, 1);
  // Documented behaviour: id match = same transaction; an amount difference
  // surfaces as a discrepancy and isBalanced stays false.
  const diff = reconcile({
    expected: [{ id: 'a', amount: 100, date: '2026-12-02', unitId: '101' }],
    actual: [{ id: 'a', amount: 120, date: '2026-12-02', unitId: '101' }],
  });
  assert.equal(diff.matched.length, 1);
  assert.equal(diff.discrepancy, 20);
  assert.equal(diff.isBalanced, false);
  assert.throws(() => reconcile({ expected: [{ amount: MAX }, { amount: 1 }] }), /safe-integer/);
});

// ---- periods.js ---------------------------------------------------------
test('periods: leap years, month lengths, toUTCDate inputs, validity', () => {
  assert.equal(isLeapYear(1900), false);
  assert.equal(isLeapYear(2000), true);
  assert.equal(isLeapYear(2024), true);
  assert.equal(isLeapYear(2023), false);
  assert.throws(() => isLeapYear(2026.5), /year/);
  assert.equal(daysInMonth(2024, 2), 29);
  assert.equal(daysInMonth(2023, 2), 28);
  assert.throws(() => daysInMonth(2026, 0), /month/);
  assert.throws(() => daysInMonth(2026, 13), /month/);
  assert.throws(() => daysInMonth('2026', 2), /year/);
  assert.equal(toUTCDate(new Date(Date.UTC(2026, 11, 15, 23, 30))).toISOString().slice(0, 10), '2026-12-15');
  assert.equal(toUTCDate(Date.UTC(2026, 11, 15)).toISOString().slice(0, 10), '2026-12-15'); // timestamp
  assert.throws(() => toUTCDate(true), /Invalid date/);
  assert.throws(() => toUTCDate('not-a-date'), /not a real date/);
  assert.throws(() => toUTCDate({}), /Invalid date/);
  assert.equal(isValidDateInput('bogus'), false);
  assert.equal(isValidDateInput(null), false);
  assert.equal(isValidDateInput('2026-12-01'), true);
  assert.equal(daysBetween('2026-12-10', '2026-12-01'), -9);
  assert.equal(addDays('2026-12-10', -5).toISOString().slice(0, 10), '2026-12-05');
  assert.throws(() => addDays('2026-12-10', 1.5), /days/);
  assert.throws(() => periodKey('bogus'), /date/);
});

test('periods: parse/monthStart/monthEnd/addMonths/next/previous/range/dueDate', () => {
  assert.throws(() => parsePeriodKey('2026-13'), /period key/);
  assert.throws(() => parsePeriodKey('2026-1'), /period key/);
  assert.throws(() => parsePeriodKey(202612), /period key/);
  assert.equal(monthStart(2026, 12).toISOString().slice(0, 10), '2026-12-01');
  assert.equal(monthStart('2026-12-15').toISOString().slice(0, 10), '2026-12-01');
  assert.throws(() => monthStart('2026', 12), /year/);
  assert.throws(() => monthStart(2026, 13), /month/);
  assert.equal(monthEnd(2026, 2).toISOString().slice(0, 10), '2026-02-28');
  assert.equal(monthEnd('2026-12-15').toISOString().slice(0, 10), '2026-12-31');
  assert.equal(addMonths('2026-01-31', 1).toISOString().slice(0, 10), '2026-02-28');
  assert.equal(addMonths('2024-01-31', 1).toISOString().slice(0, 10), '2024-02-29');
  assert.equal(addMonths('2026-03-31', -1).toISOString().slice(0, 10), '2026-02-28');
  assert.throws(() => addMonths('2026-01-01', 1.5), /months/);
  assert.equal(nextPeriod('2026-12'), '2027-01');
  assert.equal(previousPeriod('2026-01'), '2025-12');
  assert.deepEqual(periodRange('2026-12', '2026-12'), ['2026-12']);
  assert.throws(() => periodRange('2026-12', '2026-01'), /after end/);
  assert.throws(() => periodRange('2026-13', '2026-12'), /period key/);
  assert.equal(dueDateForPeriod('2026-02', 31).toISOString().slice(0, 10), '2026-02-28');
  assert.equal(dueDateForPeriod('2026-12').toISOString().slice(0, 10), '2026-12-01');
  assert.throws(() => dueDateForPeriod('2026-12', 0), /dayOfMonth/);
  assert.throws(() => dueDateForPeriod('2026-12', 32), /dayOfMonth/);
  assert.throws(() => dueDateForPeriod('2026-13', 5), /period key/);
  assert.equal(isDateInPeriod('2026-12-15', '2026-11'), false);
  assert.equal(isoDate(new Date(Date.UTC(2026, 0, 5))), '2026-01-05');
});

// ---- i18n.js ------------------------------------------------------------
test('i18n: locale resolution, fallbacks, JPY formatting, month names', () => {
  assert.equal(resolveLocale(123), 'en');
  assert.equal(resolveLocale('fr-FR'), 'en');
  assert.equal(resolveLocale('ar-EG'), 'ar');
  assert.equal(t('credit', 'xx'), 'Credit balance');
  assert.equal(getStrings().outstanding, 'Outstanding balance');
  assert.equal(getStrings('xx').outstanding, 'Outstanding balance');
  assert.equal(direction('fr'), 'ltr');
  assert.equal(direction(), 'ltr');
  assert.match(formatMoneyLocalized(500, 'JPY', 'en-EG'), /500/);
  assert.match(formatMoneyLocalized(50000, 'EGP', 'ar'), /500|٥٠٠/);
  assert.match(formatMoneyLocalized(50000, 'EGP', 'en'), /500/);
  assert.match(formatMoneyLocalized(50000, 'EUR', 'de-DE'), /500/);
  assert.equal(monthName(1, 'en'), 'January');
  const arJan = monthName(1, 'ar');
  assert.equal(typeof arJan, 'string');
  assert.ok(arJan.length > 0 && arJan !== 'January');
  assert.throws(() => monthName(0), /month/);
  assert.throws(() => monthName(1.5), /month/);
});
