# أمثلة — مبنى وهمي من البداية للنهاية

كل البيانات تجريبية: مبنى «صن رايز»، وحدتان، بالجنيه المصري.

```js
import {
  monthlyFee, buildDue, allocatePayment, calculateBalance,
  calculatePenalty, totalsByCategory, buildStatement, ageingReport, t,
} from '@aqaryhub/finance-toolkit';

// 1. الرسوم: الوحدة 101 مساحتها 82.5 م²، والوحدة 102 مساحتها 100 م²
const fee101 = monthlyFee({ baseFee: 30000, perSquareMetre: 100, areaSqm: 82.5 }); // 38250
const fee102 = monthlyFee({ baseFee: 30000, perSquareMetre: 100, areaSqm: 100 }); // 40000

// 2. مستحقات أكتوبر ونوفمبر 2026
const dues = [
  buildDue({ id: '101-2026-10', unitId: '101', period: '2026-10', amount: fee101, dueDate: '2026-10-05' }),
  buildDue({ id: '101-2026-11', unitId: '101', period: '2026-11', amount: fee101, dueDate: '2026-11-05' }),
  buildDue({ id: '102-2026-10', unitId: '102', period: '2026-10', amount: fee102, dueDate: '2026-10-05' }),
];

// 3. الوحدة 101 تدفع 50000 في 2026-12-01 — FIFO يسدّد أكتوبر أولًا
const { allocations, remainingCredit } = allocatePayment(50000, dues.filter((d) => d.unitId === '101'));
// أكتوبر: سُدّد 38250 بالكامل. نوفمبر: سُدّد 11750 وبقي 26500.

// 4. غرامة تأخير على رصيد نوفمبر المتبقي (5 أيام سماح، 5%)
const { penalty, daysLate } = calculatePenalty({
  outstanding: 26500, dueDate: '2026-11-05', asOfDate: '2026-12-01',
  type: 'percent', rateBps: 500, graceDays: 5,
}); // daysLate 21, penalty 1325

// 5. المصروفات وكشف الحساب الشهري
const expenses = [
  { id: 'e1', amount: 20000, category: 'cleaning', date: '2026-12-02' },
  { id: 'e2', amount: 15000, category: 'security', date: '2026-12-03' },
];
console.log(totalsByCategory(expenses));
console.log(buildStatement({ openingBalance: 100000, period: '2026-12', dues, payments: [{ amount: 50000 }], expenses }));
console.log(ageingReport(dues, '2026-12-01').buckets);
console.log(t('outstanding', 'ar')); // الرصيد المستحق
```
