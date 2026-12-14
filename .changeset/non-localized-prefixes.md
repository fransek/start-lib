---
"@fransek/start": patch
---

`nonLocalizedPrefixes` in `defineConfig` adds to `/api` instead of replacing it, so an application that lists its own prefix (`["/webhooks"]`, say) no longer sends its API calls through the locale redirect. `/api` is always exempt and no longer needs listing; the templates and docs drop it.
