---
name: start-components
description: >-
  Replace the React components @fransek/start renders itself (the loading
  spinner, the error card, the error reference id, the not-found page, the
  auth email layout)
  with the app's own, through src/start.components.tsx and defineComponents.
  Use when asked to restyle or change the loading state, the error fallback
  or retry card, how an error id is shown, the 404 page, or the look of
  auth emails.
---

# Swapping the package's components

The package renders a few components itself: the loading state of every
module and `Suspense`, the error card of every boundary, the error id it
quotes, the not-found page, and the layout of the auth emails. Each can be replaced with the
app's own, once, in `src/start.components.tsx`. A replacement is rendered
everywhere the package would have rendered its own.

| Component           | Props (type, from)                                                    | Rendered as                                                                |
| ------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `Loading`           | `LoadingProps`, `@fransek/start/module/loading`                       | the fallback of `Suspense` and every module, and the router's pending view |
| `AppErrorComponent` | `AppErrorComponentProps`, `@fransek/start/module/app-error-component` | the card `ErrorBoundary`, every module and `ErrorComponent` show           |
| `ErrorReference`    | `ErrorReferenceProps`, `@fransek/start/module/error-reference`        | the id to quote, on that card and in `toast.error`                         |
| `NotFound`          | `NotFoundProps`, `@fransek/start/module/not-found`                    | the router's not-found page                                                |
| `LinkEmail`         | `LinkEmailProps`, `@fransek/start/email/link-email`                   | the layout of the auth emails                                              |

## How

Create `src/start.components.tsx` (the plugin's default path; pass
`start({ components })` in `vite.config.ts` for another) and default-export
the replacements through `defineComponents`. Name only the ones you replace:

```tsx
// src/start.components.tsx
import { defineComponents } from "@fransek/start/app/components";
import type { AppErrorComponentProps } from "@fransek/start/module/app-error-component";
import { DefaultLoading } from "@fransek/start/module/default-loading";
import { ErrorReference } from "@fransek/start/module/error-reference";
import type { LoadingProps } from "@fransek/start/module/loading";

function Loading(props: LoadingProps) {
  return (
    <div className="flex justify-center p-6" data-testid={props["data-testid"]}>
      <DefaultLoading className={props.className} />
    </div>
  );
}

function ErrorCard({ error, onRetry }: AppErrorComponentProps) {
  return (
    <div role="alert">
      <p>{error.displayMessage}</p>
      <ErrorReference error={error} />
      <button type="button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

export default defineComponents({ Loading, AppErrorComponent: ErrorCard });
```

The file is picked up when the dev server starts; restart it after creating
the file for the first time.

## Rules

- **Never render the component you are replacing.** A replacement `Loading`
  that renders `Loading` from `@fransek/start/module` renders itself forever.
  Wrap the package's own instead: `DefaultLoading`,
  `DefaultAppErrorComponent`, `DefaultErrorReference`, `DefaultNotFound` (each from
  `@fransek/start/module/default-<kebab-name>`) and `DefaultLinkEmail` (from
  `@fransek/start/email/default-link-email`). Rendering a _different_
  swappable component is fine, as `ErrorCard` renders `ErrorReference` above,
  which then is the app's own if that is replaced too.
- **Strings come from translations**, not literals. A replacement that shows
  text reads it with `useTranslation` from `@fransek/start/i18n`, from a
  translations file of its own (`src/components/<name>/translations.ts`) or
  from the package's strings in `start.translations.ts`. The example's
  "Try again" is a literal only to keep it short.
- **Keep the behaviour the props carry.** `AppErrorComponent` must offer
  `onRetry`, which is the module's retry (it reloads the route), and should
  show `error.displayMessage`, never `error.message`. `ErrorReference` is
  what a user quotes in a bug report; keep the id (`error.requestId ??
  error.id`) copyable, and call `onKeepOpenChange(true)` while anything it
  opens over the page is up (then `false`), so a toast does not close under it. `Loading` must accept `className` and `data-testid`.
- **The file loads in the browser as well as on the server.** Keep it free
  of server-only imports. A `LinkEmail` replacement brings react-email into
  the browser bundle in development; put it in its own file and accept that,
  or leave the email layout alone.
- A shared presentational component the replacement is built from belongs in
  `src/components/`, not in a module.

Check the result with `typecheck` and `build`, then in the dev server: a
module whose loader is still pending shows `Loading`, and one whose loader
fails (a stopped database, say) shows `AppErrorComponent` with its retry,
and a path that matches no route shows `NotFound`.
