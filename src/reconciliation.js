// Aqary Hub — reconciliation.js
// Match actual transactions against expected ones (by id, then by
// amount+date). Reports matched pairs, unmatched items and the total
// discrepancy in minor units.
import { assertNonNegativeAmount } from './money.js';
import { toUTCDate } from './periods.js';

function keyOf(tx) {
  const date = tx.date ? toUTCDate(tx.date).toISOString().slice(0, 10) : '';
  return `${tx.amount}|${date}|${tx.unitId ?? ''}`;
}

export function reconcile({ expected = [], actual = [] } = {}) {
  if (!Array.isArray(expected)) throw new TypeError('expected must be an array');
  if (!Array.isArray(actual)) throw new TypeError('actual must be an array');
  expected.forEach((e, i) => assertNonNegativeAmount(e?.amount, `expected[${i}].amount`));
  actual.forEach((a, i) => assertNonNegativeAmount(a?.amount, `actual[${i}].amount`));

  const actualById = new Map();
  const actualByKey = new Map();
  actual.forEach((a, i) => {
    if (a.id) actualById.set(String(a.id), { tx: a, index: i });
    const k = keyOf(a);
    if (!actualByKey.has(k)) actualByKey.set(k, []);
    actualByKey.get(k).push({ tx: a, index: i });
  });

  const used = new Set();
  const matched = [];
  const unmatchedExpected = [];
  for (const exp of expected) {
    let hit = null;
    if (exp.id && actualById.has(String(exp.id)) && !used.has(actualById.get(String(exp.id)).index)) {
      hit = actualById.get(String(exp.id));
    } else {
      const candidates = actualByKey.get(keyOf(exp)) ?? [];
      hit = candidates.find((c) => !used.has(c.index)) ?? null;
    }
    if (hit) { used.add(hit.index); matched.push({ expected: exp, actual: hit.tx }); }
    else unmatchedExpected.push(exp);
  }
  const unmatchedActual = actual.filter((_, i) => !used.has(i));
  const expectedTotal = expected.reduce((s, e) => s + e.amount, 0);
  const actualTotal = actual.reduce((s, a) => s + a.amount, 0);
  return {
    matched, unmatchedExpected, unmatchedActual,
    expectedTotal, actualTotal, discrepancy: actualTotal - expectedTotal,
    isBalanced: unmatchedExpected.length === 0 && unmatchedActual.length === 0 && expectedTotal === actualTotal,
  };
}
