# مرجع الواجهة البرمجية API (الإصدار 0.1.0)

جميع الدوال نقية (pure)، وترمي خطأً وصفيًا عند إدخال غير صالح، وتستخدم
وحدات صغرى صحيحة. الاستيراد من جذر الحزمة أو من ملف منفرد.

## money — `src/money.js`
- `minorUnitsPerMajor(currency)` — عدد الوحدات الصغرى في الوحدة الكبرى (جنيه/دولار 100، ين 1، دينار كويتي 1000).
- `assertSafeAmount / assertNonNegativeAmount / assertPositiveAmount`
- `addAmounts(a, b)` و`subtractAmounts` و`sumAmounts` — ترمي خطأً عند تجاوز الحد الآمن للأعداد الصحيحة.
- `multiplyAmount(amount, numerator, denominator = 1, rounding = 'half-up')` — حساب دقيق عبر `BigInt`. أوضاع التقريب: `half-up | floor | ceil | trunc | half-even`.
- `percentOf(amount, percentNumerator, percentDenominator = 100)`
- `splitAmount(amount, parts)` — حصص صحيحة؛ الباقي يذهب للحصص الأولى؛ مجموع الحصص يساوي المبلغ دائمًا.
- `parseMajorStringToMinor('500.25', 'EGP')` ← `50025`. لا يستخدم `parseFloat` أبدًا؛ يرفض الكسور الزائدة.
- `toMajorString(amount, currency)` ← `'500.25'`.
- `formatMinorUnits(amount, currency, locale)` — للعرض فقط عبر `Intl.NumberFormat`.

## periods — `src/periods.js`
- `isLeapYear` و`daysInMonth` و`toUTCDate` و`daysBetween` و`addDays` و`addMonths` (31 يناير + شهر = 28/29 فبراير).
- `periodKey` ← `'2026-12'`، و`parsePeriodKey` و`monthStart` و`monthEnd` و`nextPeriod` و`previousPeriod` و`periodRange` و`dueDateForPeriod` و`isDateInPeriod` و`isoDate`.

## balance — `src/balance.js`
- `calculateBalance(totalDues, totalPayments)` ← `{ outstanding, credit }`.
- `balanceFromLists(dues, payments)` و`unitBalance(unitId, dues, payments)` و`isSettled(balance)`.

## allocation — `src/allocation.js`
- `allocatePayment(payment, dues)` ← `{ allocations, remainingCredit, totalPaid, totalOutstanding }`. كل توزيع هو `{ ...due, paid, outstanding, fullyPaid }`. تُرتَّب المستحقات FIFO حسب `dueDate` (الأقدم أولًا)؛ المستحقات بلا تاريخ تأتي أخيرًا.
- `sortDuesFIFO(dues)` و`applyCredit(credit, dues)` و`allocateWithCredit(payment, dues, existingCredit)`.

## fees — `src/fees.js`
- `monthlyFee({ baseFee, perSquareMetre?, areaSqm?, fixedExtras? })` — المساحة تقبل خانة عشرية واحدة.
- `prorataFee` (نسبي حسب أيام الشهر) و`feeForMonths` و`buildDue` و`totalDues`.

## penalties — `src/penalties.js`
- `daysLate(dueDate, asOfDate, graceDays = 0)`.
- `calculatePenalty({ outstanding, dueDate, asOfDate, graceDays?, type?, rateBps?, fixedAmount?, perDayAmount?, capAmount?, maxDays? })` ← `{ penalty, daysLate, type, outstanding, capped }`. الأنواع: `fixed | percent | per-day | percent-per-day`؛ و`rateBps` بالنقاط الأساسية (500 = 5%).

## expenses — `src/expenses.js`
- الفئات: `maintenance, cleaning, security, utilities, elevator, gardening, administration, insurance, repairs, other`.
- `totalsByCategory` و`totalsByPeriod` و`totalExpenses` و`filterExpenses` و`validateExpense` و`validateCategory`.

## budget — `src/budget.js`
- `budgetVariance(budget, actual)` ← `{ budget, actual, variance, varianceBps, overBudget, underBudget, onBudget }`.
- `budgetSummary(budgets, actualsByCategory)`.

## reporting — `src/reporting.js`
- `buildStatement({ openingBalance?, dues?, payments?, expenses?, period? })`.
- `ageingReport(dues, asOfDate)` — الفئات: `current | 1-30 | 31-60 | 61-90 | 90+`.
- `summaryReport({ dues?, payments?, expenses? })`.

## validation — `src/validation.js`
- `validateTransaction(tx)` ← قائمة أخطاء (فارغة = صالح)؛ `assertTransaction` ترمي الخطأ الأول؛ `validateDue` و`validatePayment`.

## reconciliation — `src/reconciliation.js`
- `reconcile({ expected, actual })` ← `{ matched, unmatchedExpected, unmatchedActual, expectedTotal, actualTotal, discrepancy, isBalanced }`. المطابقة بالمعرّف أولًا ثم بالمبلغ+التاريخ+الوحدة.

## i18n — `src/i18n.js`
- `t(key, locale)` و`getStrings` و`resolveLocale` و`direction` (العربية `rtl`) و`formatMoneyLocalized` و`monthName`. اللغتان: `en` و`ar`.
