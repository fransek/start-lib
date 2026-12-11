---
"@fransek/start": minor
---

Make the package's own React components replaceable. An application's `src/start.components.tsx` (or the file the plugin's `components` option names) default-exports `defineComponents({ ... })` from `@fransek/start/app/components`, and each component given is rendered wherever the package rendered its own: `Loading` (module and `Suspense` fallback), `AppErrorComponent` (the error card the boundaries and the router's error component show), `ErrorReference` (the id on that card and in `toast.error`) and `LinkEmail` (the auth emails' layout). The package's own are exported as `DefaultLoading`, `DefaultAppErrorComponent`, `DefaultErrorReference` and `DefaultLinkEmail`, for a replacement to wrap. **Breaking:** `Loading` takes `LoadingProps` (`className`, `data-testid`) rather than every `Spinner` prop.
