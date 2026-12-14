---
"@fransek/create-start": patch
---

The full template's end-to-end suite covers the content security policy, sign-in rate limiting, locale prefixes and redirects, the todos (persistence, per-user isolation, signed-out access) and the canonical link after client-side navigation. A shared `e2e/fixtures.ts` gives each test its own client address, so specs can sign up without hitting Better Auth's rate limit, and fails any test whose page reports a CSP violation.
