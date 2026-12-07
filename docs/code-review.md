# Code review and fixes, 2026

In October 2026 I ran a structured code review of the whole repository, focused on security, overly
defensive or complicated code, and hard-coded values. It produced 30 findings, each with an ID, a severity, the affected
locations, the impact and a proposed fix:

| Severity | Meaning |
|---|---|
| Critical | Exploitable by an anonymous visitor |
| High | Serious security weakness, data-integrity risk or large user-facing problem |
| Medium | Real defect or maintainability problem with limited impact |
| Low | Cleanup, consistency or small quality improvement |

Each fix was made with tests, documented in a fix report, and committed under a message that starts with the finding's
ID (the larger ones got a written plan first). That is why the history contains messages such as "MED-7 fixed: …".
The plans and fix reports are kept out of the repository; this page lists the outcomes.

| ID | Severity | Area | Finding and fix | Commit |
|---|---|---|---|---|
| CRIT-1 | Critical | Security | Read access to the `schools` collection through the public Payload API | [`a5e87de`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/a5e87de) |
| CRIT-2 | Critical | Security | `POST /api/pakty`: server-side validation and abuse protection (rate limits, honeypot, email cooldown) | [`7f6f4f5`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/7f6f4f5), [`6c09d34`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/6c09d34) |
| HIGH-1 | High | Security | CMS role model (admin / editor / viewer) enforced on every collection, with an access-matrix test | [`f3c3fbc`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/f3c3fbc) |
| HIGH-2 | High | Security | `POST /api/newsletter`: validation and abuse protection | [`67f3d89`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/67f3d89) |
| HIGH-3 | High | Security | Dependencies with known vulnerabilities upgraded | [`f84669b`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/f84669b) |
| HIGH-4 | High | Performance | The pact form no longer downloads a 52 MB JSON file in the browser; the school lookup moved to the server | [`bee34f7`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/bee34f7), [`5eb3c53`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/5eb3c53) |
| MED-1 | Medium | Privacy | No personal data or full HTTP responses in logs | [`033ee2a`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/033ee2a) |
| MED-2 | Medium | Data integrity | The server no longer trusts school and region data computed by the client | [`bee34f7`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/bee34f7), [`5eb3c53`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/5eb3c53) |
| MED-3 | Medium | Data integrity | Check-then-insert replaced by unique indexes and atomic upserts | [`7813b7f`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/7813b7f) |
| MED-4 | Medium | Configuration | Required secrets fail fast at startup (`lib/env.ts`) instead of falling back to `''` | [`3b055f9`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/3b055f9) |
| MED-5 | Medium | Architecture | Two database connections no longer share one global Mongoose instance; DNS override made opt-in | [`2bbcb86`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/2bbcb86) |
| MED-6 | Medium | Security | Third-party donation script loaded once, its ID set in the CMS | [`1610b50`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/1610b50) |
| MED-7 | Medium | Security | Payload CSRF origin, security headers, report-only CSP | [`0887285`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/0887285) |
| MED-8 | Medium | Security | Hidden activities readable through the API only when logged in | [`f3b63d1`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/f3b63d1) |
| MED-9 | Medium | Flexibility | Links, contact and organisation data moved from code into CMS settings (validated fields) | [`fa047d0`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/fa047d0) |
| MED-10 | Medium | Duplication | One Brevo client for pact confirmations and CMS emails | [`fa047d0`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/fa047d0) |
| MED-11 | Medium | Performance | One cached statistics layer instead of three near-identical endpoints | [`c030b48`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/c030b48) |
| MED-12 | Medium | Bug | Broken internal links: checked, closed without code changes | no change needed |
| MED-13 | Medium | Bug | Article page without a cover image: closed by the owner without code changes | no change needed |
| MED-14 | Medium | Performance | N+1 queries on `/dzialam` replaced by one query | [`2d4a441`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/2d4a441) |
| LOW-1 | Low | Dead code | Example route, unused fetches and modules, commented-out blocks removed | [`bfe9adb`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/bfe9adb) |
| LOW-2 | Low | Simplicity | Checks and fallbacks that cannot trigger removed | [`4759321`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/4759321) |
| LOW-3 | Low | Simplicity | Simpler cascading state in the pact form | [`6150bd1`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/6150bd1) |
| LOW-4 | Low | Simplicity | Shared helpers, generated types instead of casts | [`5aaacaf`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/5aaacaf) |
| LOW-5 | Low | Flexibility | Named constants for repeated magic values | [`89159ea`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/89159ea) |
| LOW-6 | Low | Bug | Typo in the voivodeship name map | [`5aaacaf`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/5aaacaf) |
| LOW-7 | Low | Bug | Duplicate React keys and unencoded query strings in the statistics view | [`c030b48`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/c030b48) |
| LOW-8 | Low | Configuration | Config leftovers and unused dependencies; Node 22 pinned | [`89159ea`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/89159ea) |
| LOW-9 | Low | Style | CSS palette variables instead of hard-coded colours | [`ae790b9`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/ae790b9) |
| LOW-10 | Low | Docs / process | README with setup instructions, tests and CI | [`3906cb6`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/3906cb6) |

After the fixes (December 2026): `npm audit` clean, typecheck and lint clean and blocking in CI, 730 unit and integration
tests (up from none at the time of the review).
