# API reference (v0.1.0)

All functions are pure, throw descriptive errors on invalid input, and use
integer minor units. Import from the package root or from individual files
(e.g. `import { allocatePayment } from '@aqaryhub/finance-toolkit/src/allocation.js'`).

## money — `src/money.js`
- `minorUnitsPerMajor(currency)` — minor units per major unit (EGP/USD 100, JPY 1, KWD 1000).
- `assertSafeAmount / assertNonNegativeAmount / assertPositiveAmount(amount, name?)`
- `addAmounts(a, b)`, `subtractAmounts(a, b)`, `sumAmounts(amounts)` — throw on safe-integer overflow.
- `multiplyAmount(amount, numerator, denominator = 1, rounding = 'half-up')` — exact via BigInt. Rounding: `half-up | floor | ceil | trunc | half-even`.
- `percentOf(amount, percentNumerator, percentDenominator = 100)`
- `splitAmount(amount, parts)` — integer shares; remainder goes to the first shares; shares always sum to `amount`.
- `parseMajorStringToMinor('500.25', 'EGP')` → `50025`. Never uses floats; rejects too many decimals.
- `toMajorString(amount, currency)` → `'500.25'`.
- `formatMinorUnits(amount, currency, locale)` — display only, via `Intl.NumberFormat`.
- `divideBigIntRounded(numerator, denominator, rounding)`, `compareAmounts(a, b)`.

## periods — `src/periods.js`
- `isLeapYear(year)`, `daysInMonth(year, month)`, `toUTCDate(value)`, `daysBetween(a, b)`, `addDays(date, days)`, `addMonths(date, months)` (clamps Jan 31 → Feb 28/29).
- `periodKey(date)` → `'2026-12'`; `parsePeriodKey`, `monthStart`, `monthEnd`, `nextPeriod`, `previousPeriod`, `periodRange(start, end)`, `dueDateForPeriod(key, dayOfMonth)`, `isDateInPeriod`, `isoDate`.

## balance — `src/balance.js`
- `calculateBalance(totalDues, totalPayments)` → `{ outstanding, credit }`.
- `balanceFromLists(dues, payments)`, `unitBalance(unitId, dues, payments)`, `isSettled(balance)`.

## allocation — `src/allocation.js`
- `allocatePayment(payment, dues)` → `{ allocations, remainingCredit, totalPaid, totalOutstanding }`. Each allocation is `{ ...due, paid, outstanding, fullyPaid }`. Dues are sorted FIFO by `dueDate` (oldest first); undated dues come last.
- `sortDuesFIFO(dues)`, `applyCredit(credit, dues)`, `allocateWithCredit(payment, dues, existingCredit)`.

## fees — `src/fees.js`
- `monthlyFee({ baseFee, perSquareMetre?, areaSqm?, fixedExtras? })` — area supports 1 decimal place.
- `prorataFee(monthlyFee, daysOccupied, year, month)`, `feeForMonths(fee, months)`, `buildDue({ id, unitId, period, amount, dueDate? })`, `totalDues(dues)`.

## penalties — `src/penalties.js`
- `daysLate(dueDate, asOfDate, graceDays = 0)`.
- `calculatePenalty({ outstanding, dueDate, asOfDate, graceDays?, type?, rateBps?, fixedAmount?, perDayAmount?, capAmount?, maxDays? })` → `{ penalty, daysLate, type, outstanding, capped }`. Types: `fixed | percent | per-day | percent-per-day`; `rateBps` is basis points (500 = 5%).

## expenses — `src/expenses.js`
- Categories: `maintenance, cleaning, security, utilities, elevator, gardening, administration, insurance, repairs, other`.
- `totalsByCategory(expenses)`, `totalsByPeriod(expenses)`, `totalExpenses(expenses)`, `filterExpenses(expenses, { category?, period?, from?, to? })`, `validateExpense`, `validateCategory`.

## budget — `src/budget.js`
- `budgetVariance(budget, actual)` → `{ budget, actual, variance, varianceBps, overBudget, underBudget, onBudget }` (`varianceBps` is `null` when budget is 0 and actual > 0).
- `budgetSummary(budgets, actualsByCategory)`.

## reporting — `src/reporting.js`
- `buildStatement({ openingBalance?, dues?, payments?, expenses?, period? })` → `{ period, openingBalance, totalDues, totalPayments, totalExpenses, outstanding, closingBalance }`.
- `ageingReport(dues, asOfDate)` — buckets `current | 1-30 | 31-60 | 61-90 | 90+`, with per-due `outstanding`, `bucket`, `daysOverdue`.
- `summaryReport({ dues?, payments?, expenses? })` — statement plus `byPeriod` and `expenseBreakdown`.

## validation — `src/validation.js`
- `validateTransaction(tx)` → string list of errors (`[]` = valid); `assertTransaction(tx)` throws the first error; `validateDue`, `validatePayment`. Checks id, type, safe-integer amount ≥ 0, currency code, date validity, and period/date consistency.

## reconciliation — `src/reconciliation.js`
- `reconcile({ expected, actual })` → `{ matched, unmatchedExpected, unmatchedActual, expectedTotal, actualTotal, discrepancy, isBalanced }`. Matches by `id` first, then by amount+date+unit.

## i18n — `src/i18n.js`
- `t(key, locale)`, `getStrings(locale)`, `resolveLocale(locale)`, `direction(locale)` (`'rtl'` for Arabic), `formatMoneyLocalized(amount, currency, locale)`, `monthName(month, locale)`. Locales: `en`, `ar`.
