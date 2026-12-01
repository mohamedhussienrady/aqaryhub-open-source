// Aqary Hub — expenses.js
// Expense categorisation and totals. Integer minor units throughout.
import { addAmounts, assertNonNegativeAmount, sumAmounts } from './money.js';
import { periodKey, toUTCDate } from './periods.js';

export const EXPENSE_CATEGORIES = Object.freeze([
  'maintenance', 'cleaning', 'security', 'utilities', 'elevator',
  'gardening', 'administration', 'insurance', 'repairs', 'other',
]);

export function validateCategory(category) {
  if (typeof category !== 'string' || !EXPENSE_CATEGORIES.includes(category)) {
    throw new RangeError(`Invalid expense category: ${String(category)} (expected one of ${EXPENSE_CATEGORIES.join(', ')})`);
  }
  return category;
}

export function validateExpense(expense, index = 0) {
  if (!expense || typeof expense !== 'object' || Array.isArray(expense)) throw new TypeError(`expenses[${index}] must be an object`);
  assertNonNegativeAmount(expense.amount, `expenses[${index}].amount`);
  validateCategory(expense.category);
  if (expense.date !== undefined && expense.date !== null) toUTCDate(expense.date, `expenses[${index}].date`);
  return expense;
}

export function totalsByCategory(expenses) {
  if (!Array.isArray(expenses)) throw new TypeError('expenses must be an array');
  const totals = Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c, 0]));
  let grandTotal = 0;
  expenses.forEach((e, i) => {
    validateExpense(e, i);
    // Checked addition: a total past the safe-integer range throws.
    totals[e.category] = addAmounts(totals[e.category], e.amount);
    grandTotal = addAmounts(grandTotal, e.amount);
  });
  return { byCategory: totals, grandTotal };
}

export function totalsByPeriod(expenses) {
  if (!Array.isArray(expenses)) throw new TypeError('expenses must be an array');
  const byPeriod = {};
  expenses.forEach((e, i) => {
    validateExpense(e, i);
    const key = e.date ? periodKey(e.date) : 'undated';
    byPeriod[key] = addAmounts(byPeriod[key] ?? 0, e.amount);
  });
  return byPeriod;
}

export function totalExpenses(expenses) {
  if (!Array.isArray(expenses)) throw new TypeError('expenses must be an array');
  return sumAmounts(expenses.map((e, i) => validateExpense(e, i).amount));
}

export function filterExpenses(expenses, { category, period, from, to } = {}) {
  if (!Array.isArray(expenses)) throw new TypeError('expenses must be an array');
  return expenses.filter((e, i) => {
    validateExpense(e, i);
    if (category && e.category !== category) return false;
    if (period && (!e.date || periodKey(e.date) !== period)) return false;
    if (from && (!e.date || toUTCDate(e.date) < toUTCDate(from))) return false;
    if (to && (!e.date || toUTCDate(e.date) > toUTCDate(to))) return false;
    return true;
  });
}
