# Contributing to aqaryhub-open-source

Thank you for considering a contribution. This project is maintained in
English and Arabic; issues and pull requests in either language are welcome.

## Ground rules

1. **Money is always integer minor units.** No floats, no `parseFloat` on
   money, no silent coercion. Every new financial function must validate
   its inputs and throw a descriptive error on invalid input.
2. **Synthetic data only.** Never commit real customer data, Firebase
   credentials, API keys, tokens or personal information.
3. **Tests for every behaviour change.** New features and bug fixes need
   `node:test` tests in `test/` that fail without the fix and pass with it.
   Aim to keep line coverage at or above 95% for `src/`.
4. **No new runtime dependencies** without prior discussion in an issue.
   The toolkit is intentionally zero-dependency.
5. **Backward compatibility.** Do not change the shape of existing public
   exports without a major-version discussion.

## Workflow

```bash
git clone https://github.com/mohamedhussienrady/aqaryhub-open-source.git
cd aqaryhub-open-source
git checkout -b feat/your-change
npm test            # must be green before you push
npm run test:coverage
npm run check
```

- Keep commits small and descriptive, e.g. `feat(fees): add pro-rata fee`,
  `fix(allocation): sort undated dues last`, `docs(ar): translate API guide`.
- Open a pull request against `main` using the PR template. Link the issue
  it closes. One logical change per PR.
- CI runs tests on Node 20, 22 and 24 plus `node --check` on every file.

## Good first issues

Look for the `good first issue` label: typically docs, translations,
extra test cases, or small validation improvements. Ask in the issue if
anything is unclear — no question is too small.

## Code style

- ES modules (`import`/`export`), Node >= 20, modern browsers.
- Pure functions where possible; no global state.
- Descriptive error messages that name the bad value and the expected shape.
- JSDoc-style comments on public functions; TypeScript types in `src/index.d.ts`.

## Reporting security issues

See [SECURITY.md](SECURITY.md). Do **not** open a public issue for a
vulnerability.
