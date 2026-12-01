# دليل البدء السريع

جميع المبالغ **بوحدات صغرى صحيحة (integer minor units)**: `50000` تعني `500.00 جنيه`.
جميع الأمثلة بيانات تجريبية (مبنى وهمي، الوحدة 101).

## التثبيت

```bash
npm install @aqaryhub/finance-toolkit
# أو للتطوير المحلي: انسخ المستودع — لا توجد اعتماديات للتثبيت
git clone https://github.com/mohamedhussienrady/aqaryhub-open-source.git
cd aqaryhub-open-source
npm test
```

## 1. رسوم الصيانة الشهرية لوحدة

```js
import { monthlyFee } from '@aqaryhub/finance-toolkit';
const fee = monthlyFee({ baseFee: 30000, perSquareMetre: 100, areaSqm: 82.5 });
// 30000 + 100 × 82.5 = 38250 وحدة صغرى (382.50 جنيه)
```

## 2. تسجيل المستحقات وتوزيع دفعة (FIFO — الأقدم أولًا)

```js
import { allocatePayment, calculateBalance } from '@aqaryhub/finance-toolkit';
const dues = [
  { id: '2026-10', amount: 38250, dueDate: '2026-10-01' },
  { id: '2026-11', amount: 38250, dueDate: '2026-11-01' },
];
const { allocations, remainingCredit } = allocatePayment(50000, dues);
// أكتوبر سُدّد بالكامل؛ نوفمبر سُدّد منه 11750 وبقي 26500؛ لا رصيد دائن
const balance = calculateBalance(76500, 50000); // { outstanding: 26500, credit: 0 }
```

## 3. غرامة التأخير

```js
import { calculatePenalty } from '@aqaryhub/finance-toolkit';
const { penalty, daysLate } = calculatePenalty({
  outstanding: 26500, dueDate: '2026-11-01', asOfDate: '2026-12-01',
  type: 'percent', rateBps: 500, graceDays: 5,
});
```

## 4. كشف الحساب الشهري

```js
import { buildStatement } from '@aqaryhub/finance-toolkit';
const statement = buildStatement({
  openingBalance: 100000, period: '2026-12',
  dues: [{ amount: 76500 }], payments: [{ amount: 50000 }],
  expenses: [{ amount: 20000, category: 'cleaning', date: '2026-12-02' }],
});
```

انظر [api.md](api.md) لكل الدوال و[examples.md](examples.md) لمثال مبنى كامل.
