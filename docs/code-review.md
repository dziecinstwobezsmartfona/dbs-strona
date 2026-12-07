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
| CRIT-1 | Critical | Security | Read access to the `schools` collection through the public Payload API | [`e517595`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/e517595) |
| CRIT-2 | Critical | Security | `POST /api/pakty`: server-side validation and abuse protection (rate limits, honeypot, email cooldown) | [`643c2a5`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/643c2a5), [`63bef3e`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/63bef3e) |
| HIGH-1 | High | Security | CMS role model (admin / editor / viewer) enforced on every collection, with an access-matrix test | [`cef63d0`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/cef63d0) |
| HIGH-2 | High | Security | `POST /api/newsletter`: validation and abuse protection | [`0df3c00`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/0df3c00) |
| HIGH-3 | High | Security | Dependencies with known vulnerabilities upgraded | [`cc03162`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/cc03162) |
| HIGH-4 | High | Performance | The pact form no longer downloads a 52 MB JSON file in the browser; the school lookup moved to the server | [`fd24b18`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/fd24b18), [`c0da268`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/c0da268) |
| MED-1 | Medium | Privacy | No personal data or full HTTP responses in logs | [`64346fe`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/64346fe) |
| MED-2 | Medium | Data integrity | The server no longer trusts school and region data computed by the client | [`fd24b18`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/fd24b18), [`c0da268`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/c0da268) |
| MED-3 | Medium | Data integrity | Check-then-insert replaced by unique indexes and atomic upserts | [`3010b15`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/3010b15) |
| MED-4 | Medium | Configuration | Required secrets fail fast at startup (`lib/env.ts`) instead of falling back to `''` | [`74d9d3c`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/74d9d3c) |
| MED-5 | Medium | Architecture | Two database connections no longer share one global Mongoose instance; DNS override made opt-in | [`bf6961d`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/bf6961d) |
| MED-6 | Medium | Security | Third-party donation script loaded once, its ID set in the CMS | [`3baf7b7`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/3baf7b7) |
| MED-7 | Medium | Security | Payload CSRF origin, security headers, report-only CSP | [`111f158`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/111f158) |
| MED-8 | Medium | Security | Hidden activities readable through the API only when logged in | [`04b8a2f`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/04b8a2f) |
| MED-9 | Medium | Flexibility | Links, contact and organisation data moved from code into CMS settings (validated fields) | [`7471968`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/7471968) |
| MED-10 | Medium | Duplication | One Brevo client for pact confirmations and CMS emails | [`7471968`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/7471968) |
| MED-11 | Medium | Performance | One cached statistics layer instead of three near-identical endpoints | [`530dd3f`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/530dd3f) |
| MED-12 | Medium | Bug | Broken internal links: checked, closed without code changes | no change needed |
| MED-13 | Medium | Bug | Article page without a cover image: closed by the owner without code changes | no change needed |
| MED-14 | Medium | Performance | N+1 queries on `/dzialam` replaced by one query | [`c58d805`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/c58d805) |
| LOW-1 | Low | Dead code | Example route, unused fetches and modules, commented-out blocks removed | [`d0ab1fc`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/d0ab1fc) |
| LOW-2 | Low | Simplicity | Checks and fallbacks that cannot trigger removed | [`b88f6cd`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/b88f6cd) |
| LOW-3 | Low | Simplicity | Simpler cascading state in the pact form | [`ae7b80a`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/ae7b80a) |
| LOW-4 | Low | Simplicity | Shared helpers, generated types instead of casts | [`5073200`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/5073200) |
| LOW-5 | Low | Flexibility | Named constants for repeated magic values | [`0685269`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/0685269) |
| LOW-6 | Low | Bug | Typo in the voivodeship name map | [`5073200`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/5073200) |
| LOW-7 | Low | Bug | Duplicate React keys and unencoded query strings in the statistics view | [`530dd3f`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/530dd3f) |
| LOW-8 | Low | Configuration | Config leftovers and unused dependencies; Node 22 pinned | [`0685269`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/0685269) |
| LOW-9 | Low | Style | CSS palette variables instead of hard-coded colours | [`657cd9d`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/657cd9d) |
| LOW-10 | Low | Docs / process | README with setup instructions, tests and CI | [`09f0003`](https://github.com/dziecinstwobezsmartfona/dbs-strona/commit/09f0003) |

After the fixes (December 2026): `npm audit` clean, typecheck and lint clean and blocking in CI, 730 unit and integration
tests (up from none at the time of the review).
