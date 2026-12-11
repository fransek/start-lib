---
"@fransek/start": minor
---

Make the package's own React components swappable. `start({ components })` takes a file per component, whose default export replaces it everywhere the package renders it: `Loading` (module and `Suspense` fallback), `AppErrorComponent` (the error card the boundaries and the router's error component show), `ErrorReference` (the id on that card and in `toast.error`) and `LinkEmail` (the auth emails' layout). The package's own are exported as `DefaultLoading`, `DefaultAppErrorComponent`, `DefaultErrorReference` and `DefaultLinkEmail`, for a replacement to wrap, and are left out of the bundle once swapped. **Breaking:** `Loading` takes `LoadingProps` (`className`, `data-testid`) rather than every `Spinner` prop.
