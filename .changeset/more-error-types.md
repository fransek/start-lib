---
"@fransek/start": minor
---

Two new `AppError` types: `CONFLICT` (409, a duplicate or stale write; logged but not sent to analytics) and `UNAVAILABLE` (503, a dependency that is down). `runQuery` now returns a `CONFLICT` instead of a `DATABASE` error when a query breaks a unique constraint, and a 503 response with no error body is read as `UNAVAILABLE` rather than `NETWORK`. Both types have default messages in `englishTranslations`; apps that spell out their own `errors` translations can add `CONFLICT` and `UNAVAILABLE` entries, or let them fall back to `default`.
