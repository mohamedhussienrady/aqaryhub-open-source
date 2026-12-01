// Aqary Hub — money.js
// Currency-safe arithmetic. ALL amounts are integer minor units
// (e.g. 50000 = 500.00 EGP). No floating point is ever used for money.
// Intermediate products use BigInt so a safe-integer input can never
// silently overflow into an imprecise double.

export const ROUNDING = Object.freeze({
  HALF_UP: 'half-up',
  FLOOR: 'floor',
  CEIL: 'ceil',
  TRUNC: 'trunc',
  HALF_EVEN: 'half-even',
});

// Minor units per major unit for common currencies (ISO 4217).
export const MINOR_UNITS = Object.freeze({
  EGP: 100, USD: 100, EUR: 100, SAR: 100, AED: 100, GBP: 100,
  JPY: 1, KWD: 1000, BHD: 1000, OMR: 1000, JOD: 1000, TND: 1000,
  INR: 100, CNY: 100, TRY: 100, MAD: 100, DZD: 100, LYD: 1000,
});

export function minorUnitsPerMajor(currency = 'EGP') {
  validateCurrencyCode(currency);
  return MINOR_UNITS[currency] ?? 100;
}

export function validateCurrencyCode(currency) {
  if (typeof currency !== 'string' || !/^[A-Z]{3}$/.test(currency)) {
    throw new TypeError(`Invalid currency code: ${String(currency)} (expected 3 uppercase letters, e.g. "EGP")`);
  }
  return currency;
}

export function assertSafeAmount(amount, name = 'amount') {
  if (!Number.isSafeInteger(amount)) {
    throw new TypeError(`Invalid ${name}: ${String(amount)} (expected a safe integer in minor units)`);
  }
  return amount;
}

export function assertNonNegativeAmount(amount, name = 'amount') {
  assertSafeAmount(amount, name);
  if (amount < 0) throw new RangeError(`Invalid ${name}: ${amount} (must be >= 0)`);
  return amount;
}

export function assertPositiveAmount(amount, name = 'amount') {
  assertSafeAmount(amount, name);
  if (amount <= 0) throw new RangeError(`Invalid ${name}: ${amount} (must be > 0)`);
  return amount;
}

function assertSafeResult(value, what) {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`${what} result ${value} exceeds the safe-integer range; split the operation`);
  }
  return value;
}

/** Round a BigInt division according to `rounding`. divisor must be > 0. */
export function divideBigIntRounded(numerator, denominator, rounding = ROUNDING.HALF_UP) {
  if (typeof numerator !== 'bigint' || typeof denominator !== 'bigint') {
    throw new TypeError('divideBigIntRounded expects BigInt arguments');
  }
  if (denominator <= 0n) throw new RangeError('Denominator must be > 0');
  const valid = Object.values(ROUNDING);
  if (!valid.includes(rounding)) throw new RangeError(`Unknown rounding mode: ${rounding}`);
  const negative = numerator < 0n;
  const abs = negative ? -numerator : numerator;
  let q = abs / denominator;
  const r = abs % denominator;
  if (r !== 0n) {
    if (rounding === ROUNDING.CEIL && !negative) q += 1n;
    else if (rounding === ROUNDING.FLOOR && negative) q += 1n;
    else if (rounding === ROUNDING.HALF_UP && r * 2n >= denominator) q += 1n;
    else if (rounding === ROUNDING.HALF_EVEN) {
      if (r * 2n > denominator || (r * 2n === denominator && q % 2n === 1n)) q += 1n;
    }
    // TRUNC: keep q
  }
  return negative ? -q : q;
}

export function addAmounts(a, b) {
  assertSafeAmount(a, 'a'); assertSafeAmount(b, 'b');
  return assertSafeResult(a + b, 'addAmounts');
}
export function subtractAmounts(a, b) {
  assertSafeAmount(a, 'a'); assertSafeAmount(b, 'b');
  return assertSafeResult(a - b, 'subtractAmounts');
}
export function sumAmounts(amounts) {
  if (!Array.isArray(amounts)) throw new TypeError('sumAmounts expects an array');
  let total = 0;
  for (const a of amounts) total = addAmounts(total, assertSafeAmount(a, 'amount'));
  return total;
}

/** amount * numerator / denominator, exact via BigInt, then rounded. */
export function multiplyAmount(amount, numerator, denominator = 1, rounding = ROUNDING.HALF_UP) {
  assertSafeAmount(amount, 'amount');
  if (!Number.isSafeInteger(numerator)) throw new TypeError(`Invalid numerator: ${numerator}`);
  if (!Number.isSafeInteger(denominator) || denominator <= 0) throw new RangeError(`Invalid denominator: ${denominator} (must be a positive safe integer)`);
  const result = divideBigIntRounded(BigInt(amount) * BigInt(numerator), BigInt(denominator), rounding);
  return assertSafeResult(Number(result), 'multiplyAmount');
}

/** percentOf(amount, percent) — percent is a plain number like 5 for 5%. Exact. */
export function percentOf(amount, percentNumerator, percentDenominator = 100) {
  return multiplyAmount(amount, percentNumerator, percentDenominator, ROUNDING.HALF_UP);
}

/** Split `amount` into `parts` integer shares; remainder goes to the first shares. */
export function splitAmount(amount, parts) {
  assertSafeAmount(amount, 'amount');
  if (!Number.isSafeInteger(parts) || parts <= 0) throw new RangeError(`Invalid parts: ${parts} (must be a positive safe integer)`);
  const base = Math.trunc(amount / parts);
  const remainder = amount - base * parts; // 0 <= |remainder| < parts, same sign as amount
  const shares = Array.from({ length: parts }, () => base);
  const step = remainder >= 0 ? 1 : -1;
  for (let i = 0; i < Math.abs(remainder); i++) shares[i] += step;
  return shares;
}

export function compareAmounts(a, b) {
  assertSafeAmount(a, 'a'); assertSafeAmount(b, 'b');
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Parse an exact decimal string such as "500.25" into minor units. Never uses parseFloat. */
export function parseMajorStringToMinor(value, currency = 'EGP') {
  const units = minorUnitsPerMajor(currency);
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new TypeError(`Invalid amount: ${value}`);
    value = String(value);
  }
  if (typeof value !== 'string' || !/^-?\d+(\.\d+)?$/.test(value.trim())) {
    throw new TypeError(`Invalid decimal amount string: ${String(value)}`);
  }
  const s = value.trim();
  const negative = s.startsWith('-');
  const digits = negative ? s.slice(1) : s;
  const [whole, frac = ''] = digits.split('.');
  const decimals = String(units).length - 1; // 100 -> 2, 1000 -> 3, 1 -> 0
  if (frac.length > decimals) {
    throw new RangeError(`Too many decimal places for ${currency}: "${value}" (max ${decimals})`);
  }
  const minor = BigInt(whole) * BigInt(units) + BigInt((frac + '0'.repeat(decimals)).slice(0, decimals) || '0');
  const signed = negative ? -minor : minor;
  return assertSafeResult(Number(signed), 'parseMajorStringToMinor');
}

/** Format minor units as an exact decimal string, e.g. 50025 -> "500.25". */
export function toMajorString(amount, currency = 'EGP') {
  assertSafeAmount(amount, 'amount');
  const units = minorUnitsPerMajor(currency);
  const decimals = String(units).length - 1;
  const negative = amount < 0;
  const abs = Math.abs(amount);
  const whole = Math.trunc(abs / units);
  const frac = abs % units;
  const text = decimals === 0 ? `${whole}` : `${whole}.${String(frac).padStart(decimals, '0')}`;
  return negative ? `-${text}` : text;
}

/** Locale-aware display formatting (display only — never parse this back). */
export function formatMinorUnits(amount, currency = 'EGP', locale = 'en-EG') {
  assertSafeAmount(amount, 'amount');
  validateCurrencyCode(currency);
  const units = minorUnitsPerMajor(currency);
  const major = amount / units; // display only; the stored value stays integer
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(major);
}
