---
"@fransek/start": minor
---

Server-only exports now come from one predictable entry point per area, `@fransek/start/<area>/server`, and browser-safe ones from `@fransek/start/<area>`. Single-file paths such as `@fransek/start/auth/session` still work. The breaking part: `@fransek/start/db` and `@fransek/start/redis` no longer exist, so import from `@fransek/start/db/server` and `@fransek/start/redis/server`.
