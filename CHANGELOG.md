# Changelog

All notable changes to this project will be documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] — Unreleased

### Added
- Integer minor-unit money module (`src/money.js`): exact add/subtract/
  multiply/divide via BigInt, rounding modes, decimal-string parsing
  (never `parseFloat`), locale formatting, currency minor-unit table.
- Balance module (`src/balance.js`): `calculateBalance`, balances from
  lists, per-unit balances.
- FIFO allocation (`src/allocation.js`): `allocatePayment` now sorts dues
  by due date (oldest first), with partial/over/zero payments, credit
  handling (`applyCredit`, `allocateWithCredit`). Backward compatible
  with the original `calculateBalance` / `allocatePayment` API.
- Monthly fees (`src/fees.js`): base + per-sqm + extras, fractional area
  (1 decimal), pro-rata fees, multi-month fees, `buildDue`.
- Late penalties (`src/penalties.js`): fixed / percent / per-day /
  percent-per-day, grace days, cap, max chargeable days.
- Expenses (`src/expenses.js`): 10 categories, totals by category/period,
  filtering.
- Budget (`src/budget.js`): variance in minor units and basis points.
- Reporting (`src/reporting.js`): financial statement, ageing buckets
  (current / 1–30 / 31–60 / 61–90 / 90+), period summary.
- Validation (`src/validation.js`): transaction/due/payment validation
  with descriptive errors, no silent coercion.
- Reconciliation (`src/reconciliation.js`): match by id or amount+date,
  unmatched items, discrepancy total.
- Periods (`src/periods.js`): UTC day math, leap years, month-end
  clamping, period ranges, due dates.
- i18n (`src/i18n.js`): English + Arabic strings, RTL direction,
  locale-aware money/month formatting.
- TypeScript definitions (`src/index.d.ts`) and public entry point
  (`src/index.js`).
- 44 `node:test` tests (no test-framework dependency); 99.5% line
  coverage of `src/` (see test report in the PR).
- Repository: README, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, ROADMAP,
  GitHub Actions CI (Node 20/22/24), Dependabot, issue/PR templates,
  English and Arabic documentation under `docs/`.

### Fixed
- `allocatePayment` no longer depends on caller-provided due order;
  it sorts FIFO by due date and validates every due.
- `monthlyFee` rejected fractional areas (e.g. 82.5 sqm) before the
  fractional-area path could run; fixed.

### Security
- Verified: no active Git hooks in the repository (only `.sample` files),
  no dependencies, no secrets in the tree.
