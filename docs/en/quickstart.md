# Quick-start guide

All amounts are **integer minor units**: `50000` means `500.00 EGP`.
All examples use synthetic data (a fictional building, unit 101).

## Install

```bash
npm install @aqaryhub/finance-toolkit
# or, for local development: clone the repo — there are no dependencies to install
git clone https://github.com/mohamedhussienrady/aqaryhub-open-source.git
cd aqaryhub-open-source
npm test
```

## 1. Monthly fee for a unit

```js
import { monthlyFee } from '@aqaryhub/finance-toolkit';
const fee = monthlyFee({ baseFee: 30000, perSquareMetre: 100, areaSqm: 82.5 });
// 30000 + 100*82.5 = 38250 minor units (382.50 EGP)
```

## 2. Record dues and allocate a payment (FIFO)

```js
import { allocatePayment, calculateBalance } from '@aqaryhub/finance-toolkit';
const dues = [
  { id: '2026-10', amount: 38250, dueDate: '2026-10-01' },
  { id: '2026-11', amount: 38250, dueDate: '2026-11-01' },
];
const { allocations, remainingCredit } = allocatePayment(50000, dues);
// October fully paid; November paid 11750, outstanding 26500; credit 0
const balance = calculateBalance(76500, 50000); // { outstanding: 26500, credit: 0 }
```

## 3. Late penalty

```js
import { calculatePenalty } from '@aqaryhub/finance-toolkit';
const { penalty, daysLate } = calculatePenalty({
  outstanding: 26500, dueDate: '2026-11-01', asOfDate: '2026-12-01',
  type: 'percent', rateBps: 500, graceDays: 5, capAmount: 10000,
});
```

## 4. Monthly statement

```js
import { buildStatement } from '@aqaryhub/finance-toolkit';
const statement = buildStatement({
  openingBalance: 100000, period: '2026-12',
  dues: [{ amount: 76500 }], payments: [{ amount: 50000 }],
  expenses: [{ amount: 20000, category: 'cleaning', date: '2026-12-02' }],
});
```

See [api.md](api.md) for every function and [examples.md](examples.md) for
a full end-to-end building scenario.
