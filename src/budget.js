// Aqary Hub — budget.js
// Budget vs actual, variance in minor units and basis points.
import { assertNonNegativeAmount, assertSafeAmount, multiplyAmount, sumAmounts } from './money.js';

export function budgetVariance(budget, actual) {
  assertNonNegativeAmount(budget, 'budget');
  assertSafeAmount(actual, 'actual');
  if (actual < 0) throw new RangeError(`Invalid actual: ${actual} (must be >= 0)`);
  const variance = actual - budget; // >0 = overspend
  const varianceBps = budget === 0 ? (actual === 0 ? 0 : null) : multiplyAmount(variance, 10_000, budget, 'half-up');
  return { budget, actual, variance, varianceBps, overBudget: variance > 0, underBudget: variance < 0, onBudget: variance === 0 };
}

export function budgetSummary(budgets, actualsByCategory) {
  if (!Array.isArray(budgets)) throw new TypeError('budgets must be an array');
  if (!actualsByCategory || typeof actualsByCategory !== 'object') throw new TypeError('actualsByCategory must be an object');
  const lines = budgets.map((b, i) => {
    if (!b || typeof b !== 'object') throw new TypeError(`budgets[${i}] must be an object`);
    if (typeof b.category !== 'string' || b.category.trim() === '') throw new TypeError(`budgets[${i}].category must be a non-empty string`);
    const actual = actualsByCategory[b.category] ?? 0;
    return { category: b.category, ...budgetVariance(b.amount, actual) };
  });
  // Totals use sumAmounts so a total past the safe-integer range throws
  // instead of silently returning an imprecise double.
  const totalBudget = sumAmounts(lines.map((l) => l.budget));
  const totalActual = sumAmounts(lines.map((l) => l.actual));
  return { lines, ...budgetVariance(totalBudget, totalActual) };
}
