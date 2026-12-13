---
"@fransek/start": minor
"@fransek/create-start": minor
---

Add `healthController` (`@fransek/start/db`), a `GET` endpoint answering 200 when the database answers `select 1` and 503 with an error id when it does not, and `limitBody` (`@fransek/start/security/body-limit`), Hono's body limit answering an oversized body with a `PAYLOAD_TOO_LARGE` error and leaving bodyless requests alone. The full template's API now serves `/api/health`, limits request bodies to 64 KB and answers CORS for `trustedOrigins` only.
