---
"@fransek/start": patch
---

Fix the dev server's browser errors in an app installed from npm: the plugin now has Vite pre-bundle the dependencies the package's browser code imports (`@fransek/ui` and, when on, Better Auth's and PostHog's clients), so `use-sync-external-store/shim` no longer fails to load. The auth emails are server-only and left out of the `@fransek/start/auth` barrel, which kept `react-email` out of the browser; import them from `@fransek/start/auth/emails`.
