---
"@fransek/start": minor
---

Move server-only exports into one predictable `@fransek/start/<area>/server` entry point per area. Browser-safe APIs remain in `@fransek/start/<area>`, while server-only areas such as database and Redis now use `@fransek/start/db/server` and `@fransek/start/redis/server`.
