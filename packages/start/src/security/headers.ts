import { enabledFeatures } from "../app/enabled-features";
import { serverEnv } from "../env/server";

/** Sent with every response, pages and API alike. */
const SECURITY_HEADERS = {
  "Strict-Transport-Security": "max-age=63072000",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Cross-Origin-Opener-Policy": "same-origin",
};

const posthogOrigin = serverEnv.VITE_POSTHOG_HOST
  ? new URL(serverEnv.VITE_POSTHOG_HOST).origin
  : undefined;

/** The Vercel toolbar's sources, per https://vercel.com/docs/vercel-toolbar/managing-toolbar. */
const VERCEL_LIVE = "https://vercel.live";

/**
 * The policy for an HTML document.
 *
 * Scripts run only with this response's nonce, or when a script that has it
 * loads them (`'strict-dynamic'`), which is how PostHog's lazily loaded
 * extensions get in without listing their host. `https:` and `'unsafe-inline'`
 * are ignored by every browser that understands nonces, and keep older ones
 * working. Styles allow inline because React renders `style` props as
 * attributes, which a nonce cannot cover.
 *
 * On a Vercel preview the toolbar is injected into the page without the nonce,
 * and `'strict-dynamic'` ignores host sources, so there the scripts are listed
 * by host instead.
 */
export function contentSecurityPolicy(
  nonce: string,
  preview = serverEnv.VERCEL_ENV === "preview",
) {
  // Only an application that sends analytics needs to reach PostHog.
  const posthog = enabledFeatures.analytics
    ? ["https://*.posthog.com", posthogOrigin]
    : [];
  const toolbar = preview ? [VERCEL_LIVE] : [];

  const directives = {
    "default-src": ["'self'"],
    "script-src": preview
      ? [`'nonce-${nonce}'`, "'self'", ...posthog, VERCEL_LIVE]
      : [`'nonce-${nonce}'`, "'strict-dynamic'", "https:", "'unsafe-inline'"],
    // Google Fonts, for the `@import` at the top of `src/styles.css`.
    "style-src": [
      "'self'",
      "'unsafe-inline'",
      "https://fonts.googleapis.com",
      ...toolbar,
    ],
    // Profile pictures are whatever URL a user's account holds.
    "img-src": ["'self'", "data:", "blob:", "https:"],
    "font-src": [
      "'self'",
      "data:",
      "https://fonts.gstatic.com",
      ...(preview ? [VERCEL_LIVE, "https://assets.vercel.com"] : []),
    ],
    "connect-src": [
      "'self'",
      ...posthog,
      ...(preview ? [VERCEL_LIVE, "wss://ws-us3.pusher.com"] : []),
    ],
    "frame-src": ["'self'", ...toolbar],
    "worker-src": ["'self'", "blob:"],
    "object-src": ["'none'"],
    "base-uri": ["'none'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };

  return Object.entries(directives)
    .map(([name, sources]) => [name, ...sources.filter(Boolean)].join(" "))
    .join("; ");
}

/**
 * A copy of `response` carrying the security headers, and for an HTML
 * document the content security policy for `nonce`. Copied, not mutated,
 * because a redirect's headers are immutable.
 *
 * A document is also `private` unless its route set a `Cache-Control` of its
 * own: every page embeds the signed-in user and a nonce meant for one
 * response, so a shared cache must never store one. `no-cache` rather than
 * `no-store`, which would also keep the page out of the back/forward cache.
 *
 * The policy is left out under `vite dev`, whose client injects inline scripts
 * of its own that no nonce reaches; the production build is what enforces it,
 * and the end-to-end suite runs against that.
 */
export function withSecurityHeaders(response: Response, nonce: string) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(name, value);
  }

  const isDocument = headers.get("content-type")?.startsWith("text/html");
  if (isDocument && !headers.has("Cache-Control")) {
    headers.set("Cache-Control", "private, no-cache");
  }
  if (isDocument && !import.meta.env.DEV) {
    headers.set("Content-Security-Policy", contentSecurityPolicy(nonce));
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
