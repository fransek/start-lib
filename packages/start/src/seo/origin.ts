import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestContext } from "../request/context";

function firstForwarded(request: Request, name: string) {
  return request.headers.get(name)?.split(",", 1)[0]?.trim() || undefined;
}

/**
 * The origin a request was made to, as the browser saw it. Behind Vercel's
 * proxy the request URL is the function's own, so the forwarded host and proto
 * are what reconstruct it.
 *
 * Derives the request context's `origin`; read it through `getOrigin`.
 */
export function originFromRequest(request: Request) {
  const url = new URL(request.url);
  const host = firstForwarded(request, "x-forwarded-host");
  const proto = firstForwarded(request, "x-forwarded-proto")?.toLowerCase();
  if (host) {
    url.host = host;
    // Setting a host without a port keeps the old one, which is the function's.
    if (!/:\d+$/.test(host)) url.port = "";
  }
  if (proto === "https") url.protocol = proto;
  return url.origin;
}

/**
 * The origin the current page was requested from. Read from the request rather
 * than configured, so preview deployments canonicalize to themselves.
 *
 * Not a server function: the root route's `beforeLoad` calls this on every
 * navigation, and a round trip there blocks every loader behind it. The browser
 * already knows the host it asked for, which is what the forwarded headers
 * reconstruct on the server, so both sides agree without one.
 */
export const getOrigin = createIsomorphicFn()
  .server(() => {
    const context = getRequestContext();
    // As `getRequestUrl` did: a page is only ever rendered inside a request, so
    // there is no origin worth falling back to.
    if (!context) throw new Error("getOrigin was called outside a request");
    return context.origin();
  })
  .client(() => window.location.origin);
