# Security Policy

## Supported versions

| Version | Supported |
|---|---|
| 0.1.x | ✅ |

## Reporting a vulnerability

**Do not open a public GitHub issue for a security vulnerability.**

Report it privately via GitHub Security Advisories on this repository
(Security → Report a vulnerability), or contact the repository owner.
Include:

- A description of the issue and its impact (especially any financial
  miscalculation, e.g. wrong allocation, rounding or penalty).
- Steps to reproduce, with synthetic data only.
- The version/commit affected.

We will acknowledge receipt, investigate, and coordinate a fix and a
release before any public disclosure.

## Scope and guarantees

- This toolkit is a **calculation library**. It never accesses networks,
  databases, Firebase, or credentials, and it must stay that way. Any
  dependency or code path that introduces network or credential access is
  out of scope and will be rejected.
- All money is integer minor units. A rounding or overflow bug is treated
  as a correctness/security issue, not a cosmetic one.
- No real customer data, Firebase configuration, API keys or tokens may
  ever be committed to this repository. CI includes a secret scan; if you
  find a secret in history, report it immediately so it can be revoked
  and purged.

## Dependency policy

The toolkit has **zero runtime dependencies** (verified in CI). The only
tooling is Node.js itself. Dependabot monitors GitHub Actions versions.
