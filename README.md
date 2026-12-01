# Aqary Hub — Finance Toolkit

Open-source financial management utilities for residential communities,
homeowners' associations (اتحاد الملاك) and property management systems.

**Zero runtime dependencies. All money in integer minor units. English + Arabic.**

> [!NOTE]
> This toolkit is independent of the commercial Aqary Hub application
> (https://aqaryhub.web.app/). It contains no Firebase credentials, no
> customer data and no production code — only synthetic example data.

## What it does

| Module | What it solves |
|---|---|
| `money` | Currency-safe arithmetic in integer minor units (no float errors) |
| `balance` | Outstanding debt / credit balances |
| `allocation` | FIFO payment allocation, partial & over-payments, credit |
| `fees` | Monthly maintenance fees, per-sqm, pro-rata |
| `penalties` | Configurable late penalties (fixed / % / per-day, grace, cap) |
| `expenses` | Expense categorisation and totals |
| `budget` | Budget vs actual, variance in minor units and basis points |
| `reporting` | Statements, ageing report, period summaries |
| `validation` | Transaction / due / payment validation (no silent coercion) |
| `reconciliation` | Match expected vs actual transactions, discrepancies |
| `periods` | Accounting periods, month boundaries, due dates (UTC, leap-year safe) |
| `i18n` | English + Arabic strings, formatting, RTL direction |

## Quick start

```bash
npm install @aqaryhub/finance-toolkit
```

```js
import { calculateBalance, allocatePayment, monthlyFee, calculatePenalty } from '@aqaryhub/finance-toolkit';

// Amounts are integer minor units: 50000 = 500.00 EGP
const fee = monthlyFee({ baseFee: 30000, perSquareMetre: 100, areaSqm: 82.5 }); // 38250
const dues = [
  { id: 'oct', amount: 50000, dueDate: '2026-10-01' },
  { id: 'nov', amount: 50000, dueDate: '2026-11-01' },
];
const { allocations, remainingCredit } = allocatePayment(60000, dues);
// allocations: oct fully paid (50000), nov paid 10000, outstanding 40000
const balance = calculateBalance(100000, 60000); // { outstanding: 40000, credit: 0 }
const { penalty } = calculatePenalty({
  outstanding: 40000, dueDate: '2026-11-01', asOfDate: '2026-12-01',
  type: 'percent', rateBps: 500, graceDays: 5,
});
```

See [docs/en/quickstart.md](docs/en/quickstart.md) and [docs/en/api.md](docs/en/api.md).
Arabic docs: [docs/ar/quickstart.md](docs/ar/quickstart.md) — التوثيق بالعربية.

## Money rule (read this first)

- **Never use floats for money.** `0.1 + 0.2 !== 0.3` in binary floating point.
- Store and compute in **integer minor units** (piastres/cents): `500.00 EGP = 50000`.
- Parse user input with `parseMajorStringToMinor('500.25')` — it never uses `parseFloat`.
- Display with `formatMinorUnits(amount, 'EGP', 'ar-EG')` or `toMajorString(amount)`.

## Development

```bash
npm test              # node --test, no test-framework dependency
npm run test:coverage # built-in Node coverage report
npm run check         # node --check on every src/test file
```

Node >= 20. No dependencies to install — `npm test` works after a plain clone.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Beginner-friendly issues are labelled
`good first issue`. Please read [SECURITY.md](SECURITY.md) before reporting
a vulnerability — do not open a public issue for it.

## License

MIT — see [LICENSE](LICENSE).
