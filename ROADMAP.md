# Roadmap

Transparent plan for this toolkit. Dates are indicative; scope is decided
in GitHub issues, not in private.

## 0.1.0 — Core toolkit (in progress, branch `feat/toolkit-v0.1.0`)

- [x] Integer minor-unit money, balance, FIFO allocation
- [x] Fees, penalties, expenses, budget, reporting, validation,
      reconciliation, periods, i18n (en/ar)
- [x] TypeScript definitions, 73 tests, 100% line/branch/function coverage
- [x] Deterministic invariant tests (allocation conservation, FIFO order
      over all input permutations, money round-trips, penalty caps)
- [x] Docs in English and Arabic, CI, Dependabot, templates
- [ ] Review, merge to `main`, tag `v0.1.0` (maintainer decision)

## 0.2.0 — Usability

- [ ] Browser UMD/ESM bundle build (still zero runtime deps)
- [ ] More currencies and Arabic-Indic digit formatting options
- [ ] CSV import/export helpers for dues/payments (synthetic-data examples)
- [ ] Instalment plans (split a large due into dated instalments)
- [ ] `good first issue` tasks: extra locales, more worked examples

## 0.3.0 — Assurance

- [x] Property-based (deterministic invariant) tests for
      allocation/money — done in 0.1.0 (`test/invariants.test.js`):
      allocation conservation, FIFO order over all permutations,
      money round-trips, penalty caps, pro-rata identities
- [ ] Published npm package `@aqaryhub/finance-toolkit` (only after
      maintainer approval — never automatic)
- [ ] Example integrations: a small demo app (separate repo/folder) that
      uses only this toolkit plus synthetic data

## Out of scope (by design)

- No network, database, Firebase, authentication or payment-gateway code.
- No storage of real customer data. This library calculates; the host
  application owns data.
- No online payments — the commercial Aqary Hub product handles that
  separately, outside this repository.

## How to influence the roadmap

Open an issue (bug report or feature request template) and explain the
real-world case. Financial-correctness issues are prioritised over
new features.
