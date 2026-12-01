# Frequently asked questions

**Why integer minor units instead of decimals?**
Binary floating point cannot represent most decimals exactly
(`0.1 + 0.2 = 0.30000000000000004`). For money that error compounds.
Integers are exact; the toolkit converts to `BigInt` for intermediate
products so even large multiplications stay exact.

**What is a minor unit?**
The smallest unit of a currency: piastre for EGP, cent for USD/EUR,
and 1 whole unit for JPY (which has no minor unit). `500.00 EGP = 50000`.

**Does this connect to Aqary Hub, Firebase or any bank?**
No. This is a pure calculation library. It has no network code, no
dependencies and no credentials. The host application owns storage,
authentication and payments.

**Can I use it in the browser?**
Yes — ES modules with no Node-only APIs except `Intl` (available in all
modern browsers). Import from `src/index.js` or the published package.

**How are payments allocated?**
FIFO: oldest due first (by due date). Any excess becomes credit for
future dues. See [methodology.md](methodology.md).

**What if a unit pays in advance?**
Record the payment; `allocatePayment` returns it as `remainingCredit`.
Store that credit on the unit and apply it with `applyCredit` next month.

**How do I report a wrong calculation?**
Open a bug report (template in `.github/ISSUE_TEMPLATE/bug_report.md`)
with synthetic data only and the expected vs actual amounts in minor units.
Financial-correctness bugs are the highest priority.

**Is there an npm package?**
Not yet. The package is prepared (`package.json`, name
`@aqaryhub/finance-toolkit`, version 0.1.0) but publication needs explicit
maintainer approval and will be announced in the changelog.
