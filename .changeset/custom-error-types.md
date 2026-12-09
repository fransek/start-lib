---
"@fransek/start": minor
---

Let an application add its own `AppError` types under `errorTypes` in `defineConfig`, each with its HTTP status and optional default severity and capture. They join `AppError.Type` and `ErrorType`, parse on the client, and take their message from `errors` in the translations. Also fixes a type cycle when `Register` holds both `config` and `appType`.
