# Examples — a fictional building, end to end

All data is synthetic: building "Sunrise Residence", 2 units, EGP.

```js
import {
  monthlyFee, buildDue, allocatePayment, calculateBalance,
  calculatePenalty, totalsByCategory, buildStatement, ageingReport, t,
} from '@aqaryhub/finance-toolkit';

// 1. Fees: unit 101 is 82.5 sqm, unit 102 is 100 sqm
const fee101 = monthlyFee({ baseFee: 30000, perSquareMetre: 100, areaSqm: 82.5 }); // 38250
const fee102 = monthlyFee({ baseFee: 30000, perSquareMetre: 100, areaSqm: 100 }); // 40000

// 2. Dues for October + November 2026
const dues = [
  buildDue({ id: '101-2026-10', unitId: '101', period: '2026-10', amount: fee101, dueDate: '2026-10-05' }),
  buildDue({ id: '101-2026-11', unitId: '101', period: '2026-11', amount: fee101, dueDate: '2026-11-05' }),
  buildDue({ id: '102-2026-10', unitId: '102', period: '2026-10', amount: fee102, dueDate: '2026-10-05' }),
];

// 3. Unit 101 pays 50000 on 2026-12-01 — FIFO settles October first
const { allocations, remainingCredit } = allocatePayment(50000, dues.filter((d) => d.unitId === '101'));
// October: paid 38250 (fully paid). November: paid 11750, outstanding 26500.

// 4. Late penalty on the remaining November balance (5 grace days, 5%)
const { penalty, daysLate } = calculatePenalty({
  outstanding: 26500, dueDate: '2026-11-05', asOfDate: '2026-12-01',
  type: 'percent', rateBps: 500, graceDays: 5,
}); // daysLate 21, penalty 1325

// 5. Expenses and the monthly statement
const expenses = [
  { id: 'e1', amount: 20000, category: 'cleaning', date: '2026-12-02' },
  { id: 'e2', amount: 15000, category: 'security', date: '2026-12-03' },
];
console.log(totalsByCategory(expenses)); // { byCategory: { cleaning: 20000, security: 15000, ... }, grandTotal: 35000 }
console.log(buildStatement({ openingBalance: 100000, period: '2026-12', dues, payments: [{ amount: 50000 }], expenses }));
console.log(ageingReport(dues, '2026-12-01').buckets);
console.log(t('outstanding', 'ar')); // الرصيد المستحق
```
