---
"@fransek/start": patch
---

Fix `AppType` referencing itself once a mounted module's repository uses `db`. `Register` lookups now read only the key they need, so `dbSchema` no longer pulls in `appType`; before, `tsc` reported TS2502 in `start.config.ts` and every RPC call came back `unknown`.
