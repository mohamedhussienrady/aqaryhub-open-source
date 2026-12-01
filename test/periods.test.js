// Tests: periods.js — UTC dates, leap years, month-end clamping.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isLeapYear, daysInMonth, toUTCDate, daysBetween, addDays, periodKey,
  parsePeriodKey, monthStart, monthEnd, addMonths, nextPeriod, previousPeriod,
  periodRange, dueDateForPeriod, isDateInPeriod, isoDate,
} from '../src/periods.js';

test('leap years and days in month', () => {
  assert.equal(isLeapYear(2024), true);
  assert.equal(isLeapYear(2026), false);
  assert.equal(isLeapYear(1900), false);
  assert.equal(isLeapYear(2000), true);
  assert.equal(daysInMonth(2024, 2), 29);
  assert.equal(daysInMonth(2026, 2), 28);
  assert.equal(daysInMonth(2026, 1), 31);
  assert.equal(daysInMonth(2026, 4), 30);
  assert.throws(() => daysInMonth(2026, 13), /month/);
  assert.throws(() => daysInMonth(2026, 0), /month/);
});

test('toUTCDate normalises and rejects invalid dates', () => {
  assert.equal(isoDate('2026-12-01'), '2026-12-01');
  assert.equal(isoDate(new Date('2026-12-01T23:00:00+02:00')), '2026-12-01');
  assert.throws(() => toUTCDate('not-a-date'), /Invalid/);
  assert.throws(() => toUTCDate(null), /Invalid/);
  assert.throws(() => toUTCDate(new Date('invalid')), /Invalid/);
});

test('daysBetween is timezone-independent', () => {
  assert.equal(daysBetween('2026-12-01', '2026-12-02'), 1);
  assert.equal(daysBetween('2026-12-02', '2026-12-01'), -1);
  assert.equal(daysBetween('2024-02-28', '2024-03-01'), 2); // leap year
  assert.equal(daysBetween('2026-02-28', '2026-03-01'), 1);
  assert.equal(daysBetween('2026-12-01', '2026-12-01'), 0);
});

test('addDays and month boundaries', () => {
  assert.equal(isoDate(addDays('2026-12-31', 1)), '2027-01-01');
  assert.equal(isoDate(monthStart('2026-12-15')), '2026-12-01');
  assert.equal(isoDate(monthEnd('2026-12-15')), '2026-12-31');
  assert.equal(isoDate(monthEnd(2024, 2)), '2024-02-29');
  assert.equal(isoDate(monthStart(2026, 2)), '2026-02-01');
});

test('addMonths clamps month-end', () => {
  assert.equal(isoDate(addMonths('2026-01-31', 1)), '2026-02-28');
  assert.equal(isoDate(addMonths('2024-01-31', 1)), '2024-02-29');
  assert.equal(isoDate(addMonths('2026-12-15', 1)), '2027-01-15');
  assert.equal(isoDate(addMonths('2026-03-31', -1)), '2026-02-28');
});

test('period keys, ranges and due dates', () => {
  assert.equal(periodKey('2026-12-01'), '2026-12');
  assert.deepEqual(parsePeriodKey('2026-12'), { year: 2026, month: 12 });
  assert.throws(() => parsePeriodKey('2026-13'), /period/);
  assert.throws(() => parsePeriodKey('12-2026'), /period/);
  assert.equal(nextPeriod('2026-12'), '2027-01');
  assert.equal(previousPeriod('2026-01'), '2025-12');
  assert.deepEqual(periodRange('2026-11', '2027-02'), ['2026-11', '2026-12', '2027-01', '2027-02']);
  assert.throws(() => periodRange('2026-12', '2026-01'), /range/);
  assert.equal(isoDate(dueDateForPeriod('2026-02', 31)), '2026-02-28');
  assert.equal(isoDate(dueDateForPeriod('2024-02', 31)), '2024-02-29');
  assert.throws(() => dueDateForPeriod('2026-02', 0), /dayOfMonth/);
  assert.throws(() => dueDateForPeriod('2026-02', 32), /dayOfMonth/);
  assert.equal(isDateInPeriod('2026-12-15', '2026-12'), true);
  assert.equal(isDateInPeriod('2026-11-30', '2026-12'), false);
});
