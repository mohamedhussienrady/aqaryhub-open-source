// Tests: validation.js, reconciliation.js, i18n.js, finance.js compat.
import test from 'node:test';
import assert from 'node:assert/strict';
import { validateTransaction, assertTransaction, validateDue, validatePayment } from '../src/validation.js';
import { reconcile } from '../src/reconciliation.js';
import { t, getStrings, direction, resolveLocale, formatMoneyLocalized, monthName } from '../src/i18n.js';
import { calculateBalance, allocatePayment, validateAmount } from '../src/finance.js';
import * as toolkit from '../src/index.js';

test('validateTransaction catches every bad field', () => {
  assert.deepEqual(validateTransaction(null), ['transaction must be an object']);
  assert.deepEqual(validateTransaction({ id: 'x', type: 'payment', amount: 100 }), []);
  const errs = validateTransaction({ id: '', type: 'gift', amount: -5, currency: 'egp', date: 'bogus', period: '2026-13' });
  assert.ok(errs.length >= 5, errs.join('; '));
  assert.throws(() => assertTransaction({ id: 'x', type: 'payment', amount: -1 }), /Invalid transaction/);
  // period must match date
  assert.ok(validateTransaction({ id: 'x', type: 'due', amount: 1, date: '2026-12-01', period: '2026-11' }).some((e) => e.includes('does not match')));
  assert.deepEqual(validateTransaction({ id: 'x', type: 'due', amount: 1, date: '2026-12-01', period: '2026-12' }), []);
});

test('validateDue / validatePayment', () => {
  assert.deepEqual(validateDue({ id: 'd', amount: 100 }), []);
  assert.ok(validatePayment({ id: 'p', amount: 0 }).some((e) => e.includes('> 0')));
  assert.deepEqual(validatePayment({ id: 'p', amount: 100 }), []);
});

test('reconcile: matched by id, matched by amount+date, discrepancies', () => {
  const expected = [
    { id: 'p1', amount: 50000, date: '2026-12-02', unitId: '101' },
    { id: 'p2', amount: 30000, date: '2026-12-03', unitId: '102' },
  ];
  const actual = [
    { id: 'p1', amount: 50000, date: '2026-12-02', unitId: '101' },
    { amount: 30000, date: '2026-12-03', unitId: '102' }, // no id, matches by key
    { id: 'extra', amount: 7000, date: '2026-12-04', unitId: '103' },
  ];
  const r = reconcile({ expected, actual });
  assert.equal(r.matched.length, 2);
  assert.equal(r.unmatchedExpected.length, 0);
  assert.equal(r.unmatchedActual.length, 1);
  assert.equal(r.expectedTotal, 80000);
  assert.equal(r.actualTotal, 87000);
  assert.equal(r.discrepancy, 7000);
  assert.equal(r.isBalanced, false);

  const clean = reconcile({ expected, actual: expected });
  assert.equal(clean.isBalanced, true);
  assert.equal(clean.discrepancy, 0);
  const missing = reconcile({ expected, actual: [] });
  assert.equal(missing.unmatchedExpected.length, 2);
  assert.throws(() => reconcile({ expected: 'x' }), /array/);
});

test('i18n: en/ar strings, direction, locale fallback', () => {
  assert.equal(t('outstanding', 'en'), 'Outstanding balance');
  assert.equal(t('outstanding', 'ar'), 'الرصيد المستحق');
  assert.equal(t('monthlyFee', 'ar'), 'رسوم الصيانة الشهرية');
  assert.equal(t('outstanding', 'fr'), 'Outstanding balance'); // unknown locale -> en
  assert.equal(t('unknown-key-xyz', 'en'), 'unknown-key-xyz');
  assert.equal(direction('ar'), 'rtl');
  assert.equal(direction('en'), 'ltr');
  assert.equal(resolveLocale('ar-EG'), 'ar');
  assert.equal(resolveLocale('EN'), 'en');
  assert.equal(getStrings('ar').credit, 'رصيد دائن');
  assert.equal(monthName(12, 'en'), 'December');
  assert.match(monthName(12, 'ar'), /./);
  assert.throws(() => monthName(13, 'en'), /month/);
  assert.match(formatMoneyLocalized(50000, 'EGP', 'en-EG'), /500/);
  assert.throws(() => formatMoneyLocalized(1.5, 'EGP'), /Invalid amount/);
});

test('finance.js backward compatibility', () => {
  assert.deepEqual(calculateBalance(100, 40), { outstanding: 60, credit: 0 });
  const r = allocatePayment(60, [{ amount: 50 }, { amount: 50 }]);
  assert.equal(r.remainingCredit, 0);
  assert.deepEqual(r.allocations.map((a) => a.paid), [50, 10]);
  // Original return shape preserved: allocations carry ...due, paid, outstanding
  assert.equal(r.allocations[0].outstanding, 0);
  validateAmount(0);
  assert.throws(() => validateAmount(-1), /must be >= 0/);
});

test('index.js exports the full public API', () => {
  for (const name of ['calculateBalance', 'allocatePayment', 'monthlyFee', 'calculatePenalty', 'totalsByCategory', 'budgetVariance', 'buildStatement', 'ageingReport', 'validateTransaction', 'reconcile', 'periodKey', 't', 'parseMajorStringToMinor', 'formatMinorUnits']) {
    assert.equal(typeof toolkit[name], 'function', `missing export: ${name}`);
  }
});
