// Aqary Hub — reporting.js
// Financial statements, ageing and summary reports (pure functions,
// synthetic-data friendly). Integer minor units throughout.
import { addAmounts, assertNonNegativeAmount, subtractAmounts, sumAmounts } from './money.js';
import { daysBetween, periodKey, toUTCDate } from './periods.js';
import { totalsByCategory } from './expenses.js';

export function buildStatement({ openingBalance = 0, dues = [], payments = [], expenses = [], period = null } = {}) {
  if (!Number.isSafeInteger(openingBalance)) throw new TypeError(`Invalid openingBalance: ${openingBalance}`);
  if (!Array.isArray(dues) || !Array.isArray(payments) || !Array.isArray(expenses)) throw new TypeError('dues, payments and expenses must be arrays');
  const totalDues = sumAmounts(dues.map((d, i) => assertNonNegativeAmount(d?.amount, `dues[${i}].amount`)));
  const totalPayments = sumAmounts(payments.map((p, i) => assertNonNegativeAmount(p?.amount, `payments[${i}].amount`)));
  const totalExpenses = totalsByCategory(expenses).grandTotal;
  // Checked arithmetic: a closing balance past the safe-integer range
  // throws instead of silently returning an imprecise double.
  const closingBalance = subtractAmounts(addAmounts(openingBalance, totalPayments), totalExpenses);
  const outstanding = Math.max(0, totalDues - totalPayments);
  return { period, openingBalance, totalDues, totalPayments, totalExpenses, outstanding, closingBalance };
}

/** Age outstanding dues into buckets as of `asOfDate`. */
export function ageingReport(dues, asOfDate) {
  if (!Array.isArray(dues)) throw new TypeError('dues must be an array');
  const asOf = toUTCDate(asOfDate, 'asOfDate');
  const buckets = { current: 0, '1-30': 0, '31-60': 0, '61-90': 0, '90+': 0 };
  const lines = dues.map((d, i) => {
    assertNonNegativeAmount(d?.amount, `dues[${i}].amount`);
    const paid = d.paid ?? 0;
    assertNonNegativeAmount(paid, `dues[${i}].paid`);
    if (paid > d.amount) throw new RangeError(`dues[${i}].paid exceeds amount`);
    const outstanding = d.amount - paid;
    let bucket = 'current';
    if (outstanding > 0 && d.dueDate) {
      const days = daysBetween(d.dueDate, asOf);
      if (days > 90) bucket = '90+';
      else if (days > 60) bucket = '61-90';
      else if (days > 30) bucket = '31-60';
      else if (days > 0) bucket = '1-30';
    }
    buckets[bucket] = addAmounts(buckets[bucket], outstanding); // checked: throws past the safe-integer range
    return { ...d, outstanding, bucket, daysOverdue: d.dueDate ? Math.max(0, daysBetween(d.dueDate, asOf)) : 0 };
  });
  const totalOutstanding = sumAmounts(Object.values(buckets));
  return { asOf: asOf.toISOString().slice(0, 10), buckets, totalOutstanding, lines };
}

export function summaryReport({ dues = [], payments = [], expenses = [] } = {}) {
  const statement = buildStatement({ dues, payments, expenses });
  const byPeriod = {};
  for (const d of dues) {
    if (d.period) byPeriod[d.period] = byPeriod[d.period] ?? { dues: 0, payments: 0 };
    if (d.period) byPeriod[d.period].dues = addAmounts(byPeriod[d.period].dues, d.amount);
  }
  for (const p of payments) {
    const key = p.period ?? (p.date ? periodKey(p.date) : 'undated');
    byPeriod[key] = byPeriod[key] ?? { dues: 0, payments: 0 };
    byPeriod[key].payments = addAmounts(byPeriod[key].payments, p.amount);
  }
  return { ...statement, byPeriod, expenseBreakdown: totalsByCategory(expenses).byCategory };
}
