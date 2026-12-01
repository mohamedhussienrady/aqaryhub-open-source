// TypeScript definitions for @aqaryhub/finance-toolkit (v0.1.0)
// All monetary amounts are integer minor units (e.g. 50000 = 500.00 EGP).
export type MinorUnits = number;
export type CurrencyCode = string;
export type RoundingMode = 'half-up' | 'floor' | 'ceil' | 'trunc' | 'half-even';
export type PenaltyType = 'fixed' | 'percent' | 'per-day' | 'percent-per-day';
export type Locale = 'en' | 'ar';

export interface Due { id?: string; unitId?: string; period?: string; amount: MinorUnits; dueDate?: string | Date; paid?: MinorUnits; [key: string]: unknown; }
export interface Payment { id?: string; unitId?: string; period?: string; amount: MinorUnits; date?: string | Date; [key: string]: unknown; }
export interface Expense { id?: string; amount: MinorUnits; category: string; date?: string | Date; description?: string; [key: string]: unknown; }
export interface Transaction { id: string; type: 'due' | 'payment' | 'expense' | 'adjustment'; amount: MinorUnits; currency?: CurrencyCode; date?: string | Date; unitId?: string; period?: string; }

export interface Balance { outstanding: MinorUnits; credit: MinorUnits; }
export interface Allocation { [key: string]: unknown; paid: MinorUnits; outstanding: MinorUnits; fullyPaid: boolean; }
export interface AllocationResult { allocations: Allocation[]; remainingCredit: MinorUnits; totalPaid: MinorUnits; totalOutstanding: MinorUnits; }

export declare const ROUNDING: Readonly<{ HALF_UP: 'half-up'; FLOOR: 'floor'; CEIL: 'ceil'; TRUNC: 'trunc'; HALF_EVEN: 'half-even'; }>;
export declare const MINOR_UNITS: Readonly<Record<string, number>>;
export declare function minorUnitsPerMajor(currency?: CurrencyCode): number;
export declare function validateCurrencyCode(currency: string): string;
export declare function assertSafeAmount(amount: number, name?: string): number;
export declare function assertNonNegativeAmount(amount: number, name?: string): number;
export declare function assertPositiveAmount(amount: number, name?: string): number;
export declare function addAmounts(a: number, b: number): number;
export declare function subtractAmounts(a: number, b: number): number;
export declare function sumAmounts(amounts: number[]): number;
export declare function multiplyAmount(amount: number, numerator: number, denominator?: number, rounding?: RoundingMode): number;
export declare function percentOf(amount: number, percentNumerator: number, percentDenominator?: number): number;
export declare function splitAmount(amount: number, parts: number): number[];
export declare function compareAmounts(a: number, b: number): -1 | 0 | 1;
export declare function parseMajorStringToMinor(value: string | number, currency?: CurrencyCode): number;
export declare function toMajorString(amount: number, currency?: CurrencyCode): string;
export declare function formatMinorUnits(amount: number, currency?: CurrencyCode, locale?: string): string;

export declare function isLeapYear(year: number): boolean;
export declare function daysInMonth(year: number, month: number): number;
export declare function toUTCDate(value: string | number | Date, name?: string): Date;
export declare function isValidDateInput(value: unknown): boolean;
export declare function daysBetween(a: string | number | Date, b: string | number | Date): number;
export declare function addDays(date: string | number | Date, days: number): Date;
export declare function periodKey(date: string | number | Date): string;
export declare function parsePeriodKey(key: string): { year: number; month: number };
export declare function monthStart(yearOrDate: number | string | Date, month?: number): Date;
export declare function monthEnd(yearOrDate: number | string | Date, month?: number): Date;
export declare function addMonths(date: string | number | Date, months: number): Date;
export declare function nextPeriod(key: string): string;
export declare function previousPeriod(key: string): string;
export declare function periodRange(startKey: string, endKey: string): string[];
export declare function dueDateForPeriod(key: string, dayOfMonth?: number): Date;
export declare function isDateInPeriod(date: string | number | Date, key: string): boolean;
export declare function isoDate(date: string | number | Date): string;

export declare function calculateBalance(totalDues: number, totalPayments: number): Balance;
export declare function balanceFromLists(dues: { amount: number }[], payments: { amount: number }[]): Balance & { totalDues: number; totalPayments: number };
export declare function unitBalance(unitId: string, dues: Due[], payments: Payment[]): Balance & { unitId: string; totalDues: number; totalPayments: number };
export declare function isSettled(balance: Balance): boolean;

export declare function sortDuesFIFO(dues: Due[]): Due[];
export declare function allocatePayment(payment: number, dues: Due[]): AllocationResult;
export declare function applyCredit(credit: number, dues: Due[]): AllocationResult;
export declare function allocateWithCredit(payment: number, dues: Due[], existingCredit?: number): AllocationResult & { appliedCredit: number };

export declare function monthlyFee(opts: { baseFee: number; perSquareMetre?: number; areaSqm?: number; fixedExtras?: number }): number;
export declare function prorataFee(monthlyFeeAmount: number, daysOccupied: number, year: number, month: number): number;
export declare function feeForMonths(monthlyFeeAmount: number, months: number): number;
export declare function buildDue(opts: { id: string; unitId: string; period: string; amount: number; dueDate?: string | Date }): Due;
export declare function totalDues(dues: Due[]): number;

export interface PenaltyOptions { outstanding: number; dueDate: string | Date; asOfDate: string | Date; graceDays?: number; type?: PenaltyType; rateBps?: number; fixedAmount?: number; perDayAmount?: number; capAmount?: number | null; maxDays?: number | null; }
export declare const PENALTY_TYPES: readonly PenaltyType[];
export declare function daysLate(dueDate: string | Date, asOfDate: string | Date, graceDays?: number): number;
export declare function calculatePenalty(opts: PenaltyOptions): { penalty: number; daysLate: number; type: PenaltyType; outstanding: number; capped: boolean };

export declare const EXPENSE_CATEGORIES: readonly string[];
export declare function validateCategory(category: string): string;
export declare function validateExpense(expense: Expense, index?: number): Expense;
export declare function totalsByCategory(expenses: Expense[]): { byCategory: Record<string, number>; grandTotal: number };
export declare function totalsByPeriod(expenses: Expense[]): Record<string, number>;
export declare function totalExpenses(expenses: Expense[]): number;
export declare function filterExpenses(expenses: Expense[], opts?: { category?: string; period?: string; from?: string | Date; to?: string | Date }): Expense[];

export declare function budgetVariance(budget: number, actual: number): { budget: number; actual: number; variance: number; varianceBps: number | null; overBudget: boolean; underBudget: boolean; onBudget: boolean };
export declare function budgetSummary(budgets: { category: string; amount: number }[], actualsByCategory: Record<string, number>): { lines: ({ category: string } & ReturnType<typeof budgetVariance>)[] } & ReturnType<typeof budgetVariance>;

export declare function buildStatement(opts?: { openingBalance?: number; dues?: Due[]; payments?: Payment[]; expenses?: Expense[]; period?: string | null }): { period: string | null; openingBalance: number; totalDues: number; totalPayments: number; totalExpenses: number; outstanding: number; closingBalance: number };
export declare function ageingReport(dues: Due[], asOfDate: string | Date): { asOf: string; buckets: Record<string, number>; totalOutstanding: number; lines: (Due & { outstanding: number; bucket: string; daysOverdue: number })[] };
export declare function summaryReport(opts?: { dues?: Due[]; payments?: Payment[]; expenses?: Expense[] }): Record<string, unknown>;

export declare function validateTransaction(tx: unknown): string[];
export declare function assertTransaction(tx: unknown): Transaction;
export declare function validateDue(due: unknown): string[];
export declare function validatePayment(payment: unknown): string[];

export declare function reconcile(opts?: { expected?: { id?: string; amount: number; date?: string | Date; unitId?: string }[]; actual?: { id?: string; amount: number; date?: string | Date; unitId?: string }[] }): { matched: { expected: unknown; actual: unknown }[]; unmatchedExpected: unknown[]; unmatchedActual: unknown[]; expectedTotal: number; actualTotal: number; discrepancy: number; isBalanced: boolean };

export declare const SUPPORTED_LOCALES: readonly Locale[];
export declare const DEFAULT_LOCALE: Locale;
export declare function resolveLocale(locale?: string): Locale;
export declare function t(key: string, locale?: string): string;
export declare function getStrings(locale?: string): Record<string, string>;
export declare function direction(locale?: string): 'rtl' | 'ltr';
export declare function formatMoneyLocalized(amount: number, currency?: CurrencyCode, locale?: string): string;
export declare function monthName(month: number, locale?: string): string;

export declare function validateAmount(amount: number): void;
export declare const calcBalance: typeof calculateBalance;
export declare const allocate: typeof allocatePayment;
