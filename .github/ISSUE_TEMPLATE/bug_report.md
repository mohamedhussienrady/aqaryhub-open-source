---
name: Bug report
about: Report a wrong calculation or other bug (financial correctness first)
title: "[bug] "
labels: ["bug"]
assignees: []
---

**Describe the bug**
A clear description. If a calculation is wrong, state the expected and actual amounts **in minor units**.

**Reproduction (synthetic data only — never real customer data)**
```js
// minimal code that reproduces the problem
import { allocatePayment } from './src/index.js';
```

**Expected / actual**
- Expected:
- Actual:

**Environment**
- Node version:
- Toolkit version / commit:

**Checklist**
- [ ] I used synthetic example data only.
- [ ] I checked the amount is expressed in integer minor units.
