# Security

`@fransek/start/security`

Security headers on every response, a nonce-based content security policy on
every document, the origins the app trusts, and a limit on request bodies.

## Setup

Wrap every response in the server entry, with the nonce the request context
made, and give the router the same nonce:

```ts
// src/server.ts
import { withSecurityHeaders } from "@fransek/start/security/headers";

export default createServerEntry({
  async fetch(request) {
    const context = createRequestContext(request, { fetchApi });
    const response = await handler.fetch(request, { context });
    return withSecurityHeaders(response, context.nonce);
  },
});
```

```ts
// src/router.tsx
import { getNonce } from "@fransek/start/security/document-nonce";

createRouter({ routeTree, ssr: { nonce: getNonce() } });
```

See [Request](request.md) for the rest of the server entry.

## What is sent

`withSecurityHeaders(response, nonce)` (server-only, from
`@fransek/start/security/headers`) returns a copy of the response with:

- on every response: `Strict-Transport-Security`, `X-Content-Type-Options:
nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy:
strict-origin-when-cross-origin`, a `Permissions-Policy` denying the camera,
  microphone and location, and `Cross-Origin-Opener-Policy: same-origin`;
- on an HTML document: `Cache-Control: private, no-cache` unless the route set
  its own, since every page embeds the signed-in user and a one-off nonce;
- on an HTML document, outside `vite dev`: the content security policy.

The policy runs only scripts carrying the response's nonce, or loaded by one
that does (`'strict-dynamic'`). It allows PostHog only with
[analytics](analytics.md) on, Google Fonts for styles and fonts, images from
any HTTPS source, and no framing. On a Vercel preview it lists the toolbar's
hosts instead of using `'strict-dynamic'`, since the toolbar is injected
without the nonce. `contentSecurityPolicy(nonce, preview?)` returns the policy
string on its own.

The policy is left out under `vite dev`, whose client injects inline scripts
no nonce reaches. Test it against a production build.

## The nonce

- `createNonce()`: a fresh nonce, which `createRequestContext` calls once per
  request.
- `getNonce()`: the current document's nonce, on both sides. On the server it
  is the request context's; in the browser it is read back from the router's
  `csp-nonce` meta tag.

A script you render yourself needs the nonce. TanStack's `ScriptOnce` and
anything the router emits get it from `ssr.nonce`.

## Origins

From `@fransek/start/security/origins`, server-only:

- `baseURL`: the origin the app serves itself from. The production domain on a
  Vercel production deployment, otherwise `BETTER_AUTH_URL`, the deployment's
  own URL, or `http://localhost:3000`. So a preview authenticates against
  itself, not production.
- `authBaseURL`: what Better Auth gets as its base URL. On a dev server
  without `BETTER_AUTH_URL` it follows the request to any `localhost` or
  `127.0.0.1` port, so `vite dev --port 3302` signs in without setting the
  variable; everywhere else it is `baseURL`.
- `trustedOrigins`: every origin the app may be reached on, which
  [Better Auth](auth.md) checks requests against. Give it to Hono's `cors`
  too, `cors({ origin: trustedOrigins, credentials: true })`, so a
  cross-origin preflight gets a refusal and there is one place to widen it for
  a client hosted elsewhere.

Off Vercel, set `BETTER_AUTH_URL` to the app's public origin.

## Request bodies

`limitBody({ maxSize? })`, from `@fransek/start/security/body-limit`
(server-only), is Hono middleware that answers a body over `maxSize` bytes
(default 64 KB) with a `PAYLOAD_TOO_LARGE` [error](error.md) and status 413.
Mount it before Better Auth's handler, so its endpoints are covered too:

```ts
import { limitBody } from "@fransek/start/security/body-limit";

app
  .use(limitBody())
  .on(["GET", "POST"], "/auth/*", (c) => auth.handler(c.req.raw));
```

Use it rather than Hono's `bodyLimit`, which turns a request without a body,
such as a `DELETE`, into a 500 on the Node server: `limitBody` skips requests
that declare no body (no `content-length` or `transfer-encoding`), and
HTTP/1.1 has no other way to send one.
