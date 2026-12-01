# Changelog

All notable changes to this project will be documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Changed
- CI: update `actions/checkout` and `actions/setup-node` from v4 to v7
  (latest stable majors, verified against the official GitHub release
  pages: checkout v7.0.1, setup-node v7.1.0); add minimal top-level
  workflow permissions (`contents: read`). Test matrix unchanged
  (Node 20/22/24) and job names unchanged, to match the branch
  protection ruleset's required status checks. Note: Node 20 reached
  end of life on 30 April 2026 — dropping it is a follow-up once the
  ruleset's required checks are updated.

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
- 73 `node:test` tests (no test-framework dependency), including
  deterministic invariant/property tests (allocation conservation,
  FIFO order over all input permutations, money round-trips, penalty
  caps, pro-rata identities); 100% line, branch and function coverage
  of `src/` as measured by `npm run test:coverage`.
- Repository: README, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, ROADMAP,
  GitHub Actions CI (Node 20/22/24), Dependabot, issue/PR templates,
  English and Arabic documentation under `docs/`.

### Fixed
- `allocatePayment` no longer depends on caller-provided due order;
  it sorts FIFO by due date and validates every due.
- FIFO tie-break corrected to a stable sort: dues with the same due
  date (or no date) now keep the caller's input order instead of
  being reordered by `id`. This restores the original implementation's
  behaviour for undated dues and is covered by a regression test.
- Integer-overflow hardening (final audit): totals in `budgetSummary`,
  `buildStatement` (closing balance), `ageingReport` (bucket totals),
  `summaryReport` (per-period totals), `reconcile` (expected/actual
  totals), `totalsByCategory` / `totalsByPeriod` and `totalDues` now
  use checked addition (`addAmounts` / `sumAmounts`) and throw past
  `Number.MAX_SAFE_INTEGER` instead of silently returning an imprecise
  double. Regression tests included.
- `monthlyFee` rejected fractional areas (e.g. 82.5 sqm) before the
  fractional-area path could run; fixed.

### Security
- Verified: no active Git hooks in the repository (only `.sample` files),
  no dependencies, no secrets in the tree.
