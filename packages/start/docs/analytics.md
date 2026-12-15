# Analytics

`@fransek/start/analytics`

[PostHog](https://posthog.com), wired into the rest of the package: every
`AppError` of a captured type reports itself, every API request is recorded as
an event, and a signed-in user is identified.

## Turning it on

1. Install `posthog-js`, `posthog-node`, `@posthog/react` and
   `@vercel/functions`.
2. Set the project key where the app is built (the shell or a `.env` file):
   `VITE_POSTHOG_KEY` for the browser and `POSTHOG_KEY` for the server, both
   the same project's key. `VITE_POSTHOG_HOST` and `POSTHOG_HOST` set the host;
   the browser defaults to `https://us.i.posthog.com`.

   Analytics is on when either key is set at build, since leaving PostHog out
   of the bundle can only happen then. `start({ analytics })` overrides that
   either way.

3. Wrap the document in `PostHogProvider`:

   ```tsx
   // src/routes/__root.tsx
   import { PostHogProvider } from "@fransek/start/analytics";

   <body>
     <PostHogProvider>
       <main>{children}</main>
     </PostHogProvider>
     <Scripts />
   </body>;
   ```

4. Add `analyticsMiddleware` to the API, before the routes:

   ```ts
   // src/server/app.ts
   import { analyticsMiddleware } from "@fransek/start/analytics/server";

   const routes = app
     .onError(errorHandler)
     .notFound(notFoundHandler)
     .use(analyticsMiddleware)
     .route("/todos", todosController);
   ```

With analytics off, `AppError` is logged but not reported, nothing PostHog
reaches the bundle, and the [content security policy](security.md) leaves
PostHog out.

## What is recorded

- **Errors.** `AppError` calls `captureAppError` from its constructor for the
  [captured types](error.md#types), with its type, severity, description,
  context, validation errors, id and request id as properties. On the server
  it is sent immediately, kept alive with `waitUntil`.
- **API requests.** `analyticsMiddleware` records an `api_request` event per
  request: route, path, masked URL, method, status, duration, and the
  `errorId` and `requestId` that tie it to a failure. It sets the
  `x-request-id` header. In-process calls during server rendering are skipped,
  and Better Auth paths are recorded by route pattern only, since they carry
  live tokens.
- **Identity.** With auth on, `PostHogProvider` identifies a signed-in user
  once PostHog loads, and [`signOut`](auth.md#in-components) resets the
  identity. Server events use the visitor's distinct id from the PostHog
  cookie.

Page views are not captured automatically (`capture_pageview: false`), and
personal data properties are masked, along with any `token` property.

## API

From `@fransek/start/analytics`:

- `PostHogProvider`: initializes `posthog-js` in the browser and provides it
  to `@posthog/react`'s hooks.
- `captureAppError(error)`: what `AppError` calls. Rarely needed directly.
- `identifyUser(id, properties?)` and `resetIdentity()`: browser-only; no-ops
  on the server.
- `getDistinctId()`: the current request's PostHog distinct id, or
  `undefined`.
- `maskUrl(url)`: a URL with every query value masked and no credentials or
  fragment, as analytics may record it.

Server-only, from `@fransek/start/analytics/server`:

- `analyticsMiddleware` (`@fransek/start/analytics/server`).
- `phServerClient` (`@fransek/start/analytics/server`): the `posthog-node`
  client, for server events of your own.
- `distinctIdFromRequest(request)` (`@fransek/start/analytics/server`): what
  the request context's `distinctId` is derived from.
- `POSTHOG_KEY` and `POSTHOG_HOST` (`@fransek/start/analytics/server`): the
  server's key and host, falling back to the `VITE_` ones.
