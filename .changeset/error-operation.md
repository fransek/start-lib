---
"@fransek/start": minor
---

**Breaking:** `AppError`'s `description` is now `operation`, both the option and the property, and so is the property `captureAppError` sends to PostHog. The name read as user-facing copy, which invited translated strings into a field that only goes to the logs and analytics. Rename `description:` to `operation:` wherever you construct an `AppError` or call `processAuthRequest`, and update any PostHog insight that groups exceptions by `description`. `runQuery`'s first parameter is the same value and keeps its position.
