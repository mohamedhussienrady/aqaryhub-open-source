// Aqary Hub — i18n.js
// English + Arabic (Modern Standard Arabic, Egypt-friendly) strings.
// No external dependency; formatting uses Intl with explicit locales.
export const SUPPORTED_LOCALES = Object.freeze(['en', 'ar']);
export const DEFAULT_LOCALE = 'en';

const STRINGS = {
  en: {
    outstanding: 'Outstanding balance', credit: 'Credit balance', totalDues: 'Total dues',
    totalPayments: 'Total payments', totalExpenses: 'Total expenses', closingBalance: 'Closing balance',
    paymentAllocated: 'Payment allocated', remainingCredit: 'Remaining credit',
    monthlyFee: 'Monthly maintenance fee', latePenalty: 'Late-payment penalty',
    fullyPaid: 'Fully paid', partiallyPaid: 'Partially paid', unpaid: 'Unpaid',
    statement: 'Financial statement', ageingReport: 'Ageing report', budget: 'Budget',
    overBudget: 'Over budget', underBudget: 'Under budget', onBudget: 'On budget',
    maintenance: 'Maintenance', cleaning: 'Cleaning', security: 'Security',
    utilities: 'Utilities', elevator: 'Elevator', gardening: 'Gardening',
    administration: 'Administration', insurance: 'Insurance', repairs: 'Repairs', other: 'Other',
  },
  ar: {
    outstanding: 'الرصيد المستحق', credit: 'رصيد دائن', totalDues: 'إجمالي المستحقات',
    totalPayments: 'إجمالي المدفوعات', totalExpenses: 'إجمالي المصروفات', closingBalance: 'الرصيد الختامي',
    paymentAllocated: 'تم توزيع الدفعة', remainingCredit: 'الرصيد الدائن المتبقي',
    monthlyFee: 'رسوم الصيانة الشهرية', latePenalty: 'غرامة التأخير',
    fullyPaid: 'مدفوع بالكامل', partiallyPaid: 'مدفوع جزئيًا', unpaid: 'غير مدفوع',
    statement: 'كشف الحساب المالي', ageingReport: 'تقرير أعمار الديون', budget: 'الميزانية',
    overBudget: 'تجاوز الميزانية', underBudget: 'أقل من الميزانية', onBudget: 'ضمن الميزانية',
    maintenance: 'صيانة', cleaning: 'نظافة', security: 'أمن',
    utilities: 'مرافق', elevator: 'مصعد', gardening: 'حدائق',
    administration: 'إدارة', insurance: 'تأمين', repairs: 'إصلاحات', other: 'أخرى',
  },
};

export function resolveLocale(locale) {
  if (typeof locale !== 'string') return DEFAULT_LOCALE;
  const base = locale.toLowerCase().split('-')[0];
  return SUPPORTED_LOCALES.includes(base) ? base : DEFAULT_LOCALE;
}

export function t(key, locale = DEFAULT_LOCALE) {
  const loc = resolveLocale(locale);
  return STRINGS[loc][key] ?? STRINGS.en[key] ?? key;
}

export function getStrings(locale = DEFAULT_LOCALE) {
  return { ...STRINGS[resolveLocale(locale)] };
}

export function direction(locale = DEFAULT_LOCALE) {
  return resolveLocale(locale) === 'ar' ? 'rtl' : 'ltr';
}

export function formatMoneyLocalized(amount, currency = 'EGP', locale = 'en-EG') {
  if (!Number.isSafeInteger(amount)) throw new TypeError(`Invalid amount: ${amount}`);
  const intlLocale = locale === 'ar' ? 'ar-EG' : locale === 'en' ? 'en-EG' : locale;
  const units = currency === 'JPY' ? 1 : 100;
  return new Intl.NumberFormat(intlLocale, { style: 'currency', currency }).format(amount / units);
}

export function monthName(month, locale = DEFAULT_LOCALE) {
  if (!Number.isSafeInteger(month) || month < 1 || month > 12) throw new RangeError(`Invalid month: ${month}`);
  const loc = resolveLocale(locale) === 'ar' ? 'ar-EG' : 'en-EG';
  return new Intl.DateTimeFormat(loc, { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, month - 1, 1)));
}
