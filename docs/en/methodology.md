# Financial calculation methodology

## 1. Minor units (the core rule)
Money is stored and computed as integers in the currency's minor unit
(EGP piastre, USD cent). `500.00 EGP` is `50000`. This removes the entire
class of binary floating-point errors (`0.1 + 0.2 !== 0.3`).

## 2. Exact multiplication and division
`multiplyAmount` converts to `BigInt` before multiplying, divides, then
rounds with an explicit mode (default `half-up`). A result that would
exceed `Number.MAX_SAFE_INTEGER` throws instead of silently losing
precision. Decimal user input is parsed character-by-character
(`parseMajorStringToMinor`); `parseFloat` is never used on money.

## 3. FIFO allocation
A payment is applied to the oldest due first. "Oldest" means earliest
`dueDate`; dues without a date come after dated dues; ties keep the
caller's original order (a stable sort, so undated dues are paid in
input order, exactly as the original implementation did). This matches the common owners'-union rule that a
payment settles the oldest overdue months first and any excess counts as
advance/credit. Invariant (tested): `totalPaid + remainingCredit === payment`
and the sum of allocations' `outstanding` equals the dues' unpaid total.

## 4. Partial payments and credit
A payment smaller than the oldest due partially pays it; the rest of the
dues stay untouched. A payment larger than all dues leaves
`remainingCredit`, which the caller stores as the unit's credit and applies
to future dues with `applyCredit` / `allocateWithCredit`.

## 5. Penalties
Penalty is computed from `daysLate` (whole UTC days past the due date,
minus a grace period, never negative). Four types: a fixed amount, a
percentage of the outstanding amount, a fixed amount per late day, or a
percentage per late day. An optional `capAmount` bounds the penalty and
`maxDays` bounds the chargeable days. Penalty is never charged on a zero
outstanding amount or while within the grace period.

## 6. Pro-rata fees
`fee * daysOccupied / daysInMonth`, rounded half-up to a whole minor unit.
The month length is the real calendar length (28/29/30/31), so February
in a leap year is handled correctly.

## 7. Dates and periods
All day arithmetic is in UTC, so results do not depend on the host
timezone or daylight saving. Periods are `YYYY-MM` keys. Adding months
clamps to the month's last day (31 January + 1 month = 28/29 February).

## 8. Rounding
Rounding is always explicit. Money functions default to half-up; callers
that need floor/ceil/trunc/half-even pass the mode. Display formatting
(`Intl.NumberFormat`) is for humans only and is never parsed back.
