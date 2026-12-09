---
"@fransek/start": minor
---

Add a barrel per area (`@fransek/start/error`, `@fransek/start/module`, …) alongside the per-file entry points. A barrel leaves out its area's server-only files, which the dev server would otherwise load in the browser; import those by path.
