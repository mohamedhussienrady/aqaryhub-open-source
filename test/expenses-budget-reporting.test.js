// Tests: expenses.js, budget.js, reporting.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { totalsByCategory, totalsByPeriod, totalExpenses, filterExpenses, EXPENSE_CATEGORIES } from '../src/expenses.js';
import { budgetVariance, budgetSummary } from '../src/budget.js';
import { buildStatement, ageingReport, summaryReport } from '../src/reporting.js';

const expenses = [
  { id: 'e1', amount: 20000, category: 'cleaning', date: '2026-12-02' },
  { id: 'e2', amount: 50000, category: 'maintenance', date: '2026-12-05' },
  { id: 'e3', amount: 10000, category: 'cleaning', date: '2026-11-20' },
];

test('expenses: totals by category and period', () => {
  const r = totalsByCategory(expenses);
  assert.equal(r.byCategory.cleaning, 30000);
  assert.equal(r.byCategory.maintenance, 50000);
  assert.equal(r.byCategory.security, 0);
  assert.equal(r.grandTotal, 80000);
  assert.deepEqual(totalsByPeriod(expenses), { '2026-12': 70000, '2026-11': 10000 });
  assert.equal(totalExpenses(expenses), 80000);
  assert.equal(totalExpenses([]), 0);
  assert.equal(EXPENSE_CATEGORIES.length, 10);
});

test('expenses: invalid category / amount throws', () => {
  assert.throws(() => totalsByCategory([{ amount: 1, category: 'parties' }]), /category/);
  assert.throws(() => totalsByCategory([{ amount: -1, category: 'cleaning' }]), /amount/);
  assert.throws(() => totalsByCategory([{ amount: 1, category: 'cleaning', date: 'bogus' }]), /date/);
  assert.throws(() => totalExpenses('x'), /array/);
});

test('expenses: filter by category, period and date range', () => {
  assert.equal(filterExpenses(expenses, { category: 'cleaning' }).length, 2);
  assert.equal(filterExpenses(expenses, { period: '2026-11' }).length, 1);
  assert.equal(filterExpenses(expenses, { from: '2026-12-01', to: '2026-12-31' }).length, 2);
});

test('budgetVariance: over / under / on budget, zero budget', () => {
  assert.deepEqual(budgetVariance(100000, 120000), { budget: 100000, actual: 120000, variance: 20000, varianceBps: 2000, overBudget: true, underBudget: false, onBudget: false });
  assert.equal(budgetVariance(100000, 90000).varianceBps, -1000);
  assert.equal(budgetVariance(100000, 100000).onBudget, true);
  assert.equal(budgetVariance(0, 0).varianceBps, 0);
  assert.equal(budgetVariance(0, 5000).varianceBps, null);
  assert.throws(() => budgetVariance(-1, 0), /budget/);
});

test('budgetSummary aggregates lines and totals', () => {
  const s = budgetSummary(
    [{ category: 'cleaning', amount: 30000 }, { category: 'maintenance', amount: 50000 }],
    { cleaning: 35000, maintenance: 40000 },
  );
  assert.equal(s.totalBudget ?? s.budget, 80000);
  assert.equal(s.actual, 75000);
  assert.equal(s.lines[0].overBudget, true);
  assert.equal(s.lines[1].underBudget, true);
  assert.throws(() => budgetSummary([{ category: '', amount: 1 }], {}), /category/);
});

test('buildStatement: opening + payments - expenses', () => {
  const s = buildStatement({
    openingBalance: 100000, period: '2026-12',
    dues: [{ amount: 100000 }], payments: [{ amount: 80000 }],
    expenses,
  });
  assert.equal(s.totalDues, 100000);
  assert.equal(s.totalPayments, 80000);
  assert.equal(s.totalExpenses, 80000);
  assert.equal(s.outstanding, 20000);
  assert.equal(s.closingBalance, 100000); // 100000 + 80000 - 80000
  assert.throws(() => buildStatement({ dues: 'x' }), /arrays/);
});

test('ageingReport buckets by days overdue', () => {
  const dues = [
    { id: 'a', amount: 10000, dueDate: '2026-12-10', paid: 0 }, // 5 days -> 1-30
    { id: 'b', amount: 20000, dueDate: '2026-10-01', paid: 5000 }, // 75 days -> 61-90, 15000 left
    { id: 'c', amount: 30000, dueDate: '2026-08-01', paid: 0 }, // 136 days -> 90+
    { id: 'd', amount: 40000, dueDate: '2026-12-20', paid: 0 }, // not yet due -> current
  ];
  const r = ageingReport(dues, '2026-12-15');
  assert.equal(r.buckets['1-30'], 10000);
  assert.equal(r.buckets['61-90'], 15000);
  assert.equal(r.buckets['90+'], 30000);
  assert.equal(r.buckets.current, 40000);
  assert.equal(r.totalOutstanding, 95000);
  assert.throws(() => ageingReport([{ amount: 10, paid: 20 }], '2026-12-15'), /exceeds/);
});

test('summaryReport groups by period', () => {
  const r = summaryReport({
    dues: [{ amount: 50000, period: '2026-12' }],
    payments: [{ amount: 50000, period: '2026-12' }],
    expenses,
  });
  assert.equal(r.byPeriod['2026-12'].dues, 50000);
  assert.equal(r.byPeriod['2026-12'].payments, 50000);
  assert.equal(r.expenseBreakdown.cleaning, 30000);
});
