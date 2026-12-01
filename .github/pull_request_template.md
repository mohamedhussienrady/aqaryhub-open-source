## Summary
<!-- What does this change do, and why? Link the issue: Closes #... -->

## Type of change
- [ ] Bug fix (financial correctness)
- [ ] New feature
- [ ] Documentation / translation
- [ ] Tests / CI / chores

## Checklist
- [ ] Money is integer minor units; no floats or `parseFloat` on money
- [ ] Inputs are validated with descriptive errors
- [ ] Tests added/updated; `npm test` is green
- [ ] Coverage of `src/` stays at or above 95% lines (`npm run test:coverage`)
- [ ] TypeScript definitions updated if the public API changed
- [ ] Docs updated (English, and Arabic where user-facing)
- [ ] Synthetic data only — no real customer data, keys or credentials
- [ ] No new runtime dependencies

## Test results
<!-- Paste the output of `npm test` and the coverage summary -->
