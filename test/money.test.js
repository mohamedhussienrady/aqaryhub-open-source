// Tests: money.js — integer minor units, exact arithmetic, parsing/formatting.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addAmounts, subtractAmounts, sumAmounts, multiplyAmount, percentOf, splitAmount,
  parseMajorStringToMinor, toMajorString, formatMinorUnits, divideBigIntRounded,
  assertSafeAmount, assertNonNegativeAmount, assertPositiveAmount, validateCurrencyCode, minorUnitsPerMajor,
  compareAmounts,
} from '../src/money.js';

test('add/subtract/sum stay exact in minor units', () => {
  assert.equal(addAmounts(50000, 25025), 75025);
  assert.equal(subtractAmounts(50000, 50000), 0);
  assert.equal(sumAmounts([100, 200, 300]), 600);
  assert.equal(sumAmounts([]), 0);
  assert.equal(addAmounts(-100, 100), 0); // signed intermediates allowed
});

test('add overflow beyond safe integer throws', () => {
  assert.throws(() => addAmounts(Number.MAX_SAFE_INTEGER, 1), /safe-integer/);
  assert.throws(() => sumAmounts([Number.MAX_SAFE_INTEGER, 1]), /safe-integer/);
});

test('multiplyAmount is exact via BigInt (no float error)', () => {
  // 0.1-style trap: 33333 * 3 / 10 must be exactly 10000 (half-up 9999.9)
  assert.equal(multiplyAmount(33333, 3, 10), 10000);
  assert.equal(multiplyAmount(10001, 1, 2, 'floor'), 5000);
  assert.equal(multiplyAmount(10001, 1, 2, 'ceil'), 5001);
  assert.equal(multiplyAmount(10001, 1, 2, 'trunc'), 5000);
  assert.equal(multiplyAmount(-10001, 1, 2, 'floor'), -5001);
  assert.equal(multiplyAmount(-10001, 1, 2, 'trunc'), -5000);
  assert.equal(multiplyAmount(100, 0), 0);
  assert.throws(() => multiplyAmount(100, 1, 0), /denominator/i);
  assert.throws(() => multiplyAmount(100, 1, 2, 'bogus'), /rounding/);
});

test('divideBigIntRounded half-even ties to even', () => {
  assert.equal(divideBigIntRounded(5n, 2n, 'half-even'), 2n); // 2.5 -> 2
  assert.equal(divideBigIntRounded(7n, 2n, 'half-even'), 4n); // 3.5 -> 4
  assert.equal(divideBigIntRounded(5n, 2n, 'half-up'), 3n);
  assert.equal(divideBigIntRounded(-5n, 2n, 'ceil'), -2n);
  assert.equal(divideBigIntRounded(-5n, 2n, 'floor'), -3n);
  assert.throws(() => divideBigIntRounded(5, 2n), /BigInt/);
  assert.throws(() => divideBigIntRounded(5n, 0n), /Denominator/);
  assert.throws(() => divideBigIntRounded(5n, 2n, 'bogus'), /rounding/);
});

test('assertPositiveAmount', () => {
  assert.equal(assertPositiveAmount(1), 1);
  assert.throws(() => assertPositiveAmount(0), /must be > 0/);
  assert.throws(() => assertPositiveAmount(-5), /must be > 0/);
});

test('percentOf uses basis-point exact math', () => {
  assert.equal(percentOf(100000, 5), 5000); // 5%
  assert.equal(percentOf(99999, 10), 10000); // 9999.9 -> 10000 half-up
  assert.equal(percentOf(0, 50), 0);
});

test('splitAmount distributes remainder to first shares and sums exactly', () => {
  assert.deepEqual(splitAmount(100, 3), [34, 33, 33]);
  assert.deepEqual(splitAmount(100, 4), [25, 25, 25, 25]);
  assert.deepEqual(splitAmount(-10, 3), [-4, -3, -3]);
  const shares = splitAmount(100000, 7);
  assert.equal(shares.reduce((a, b) => a + b, 0), 100000);
  assert.throws(() => splitAmount(100, 0), /parts/);
});

test('parseMajorStringToMinor never uses floats', () => {
  assert.equal(parseMajorStringToMinor('500.25', 'EGP'), 50025);
  assert.equal(parseMajorStringToMinor('0.10', 'EGP'), 10);
  assert.equal(parseMajorStringToMinor('-12.34', 'EGP'), -1234);
  assert.equal(parseMajorStringToMinor('500', 'JPY'), 500);
  assert.equal(parseMajorStringToMinor(500.25, 'EGP'), 50025); // number input is stringified exactly
  assert.throws(() => parseMajorStringToMinor(Infinity, 'EGP'), /Invalid amount/);
  assert.throws(() => parseMajorStringToMinor(NaN, 'EGP'), /Invalid amount/);
  assert.equal(parseMajorStringToMinor('1.234', 'KWD'), 1234);
  assert.throws(() => parseMajorStringToMinor('500.123', 'EGP'), /decimal places/);
  assert.throws(() => parseMajorStringToMinor('500.5', 'JPY'), /decimal places/);
  assert.throws(() => parseMajorStringToMinor('abc', 'EGP'), /Invalid decimal/);
  assert.throws(() => parseMajorStringToMinor('1,000.00', 'EGP'), /Invalid decimal/);
  assert.throws(() => parseMajorStringToMinor('', 'EGP'), /Invalid decimal/);
});

test('toMajorString round-trips parse', () => {
  for (const v of [0, 1, 99, 50025, -1234, 100000]) {
    assert.equal(parseMajorStringToMinor(toMajorString(v, 'EGP'), 'EGP'), v);
  }
  assert.equal(toMajorString(50025, 'EGP'), '500.25');
  assert.equal(toMajorString(500, 'JPY'), '500');
  assert.equal(toMajorString(1234, 'KWD'), '1.234');
});

test('formatMinorUnits displays a currency value', () => {
  const s = formatMinorUnits(50000, 'EGP', 'en-EG');
  assert.match(s, /500/);
  assert.match(formatMinorUnits(50000, 'EGP', 'ar-EG'), /٥٠٠|500/);
});

test('validation rejects bad amounts and currencies', () => {
  for (const bad of [0.5, NaN, Infinity, '100', null, undefined, 2 ** 60]) {
    assert.throws(() => assertSafeAmount(bad), /Invalid/, String(bad));
  }
  assert.throws(() => assertNonNegativeAmount(-1), /must be >= 0/);
  assert.throws(() => validateCurrencyCode('egp'), /currency/);
  assert.throws(() => validateCurrencyCode('EG'), /currency/);
  assert.equal(validateCurrencyCode('EGP'), 'EGP');
  assert.equal(minorUnitsPerMajor('JPY'), 1);
  assert.equal(minorUnitsPerMajor('KWD'), 1000);
  assert.equal(minorUnitsPerMajor('XXX'), 100); // unknown code defaults to 100
  assert.equal(compareAmounts(1, 2), -1);
  assert.equal(compareAmounts(2, 2), 0);
  assert.equal(compareAmounts(3, 2), 1);
});
