import type { ParsedLocation } from "@tanstack/react-router";
import { getSession } from "./loader";
import type { SessionUser } from "./session";

// Only its origin matters: it stands in for "this site" while a return path
// is parsed, and no real origin can equal it.
const PLACEHOLDER_ORIGIN = "http://return-path.invalid";

/**
 * A return path from a URL — a sign-in page's `?redirect=` — that is safe to
 * navigate to, or `undefined`.
 *
 * Only a path on this site is accepted: anything that would leave it (an
 * absolute URL, `//evil.example`, `/\evil.example`, a tab or newline that the
 * browser strips into one of those) is dropped, so the parameter cannot turn
 * the sign-in page into an open redirect. Pass `current`, the page's own
 * pathname, to drop a path back to it too: the sign-in page sends a signed-in
 * visitor on, and would otherwise send them to itself forever.
 */
export function returnPath(value: unknown, current?: string) {
  if (typeof value !== "string" || !value.startsWith("/")) return undefined;

  let url: URL;
  try {
    url = new URL(value, PLACEHOLDER_ORIGIN);
  } catch {
    return undefined;
  }
  // The parser resolves what a browser would, so a path that only looks
  // relative ends up on another origin here.
  if (url.origin !== PLACEHOLDER_ORIGIN) return undefined;
  if (current !== undefined && url.pathname === current) return undefined;
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * The signed-in user, for a route's `beforeLoad`; a signed-out visitor is
 * sent to sign in instead, with the page they asked for to come back to.
 *
 * `signIn` builds the redirect from that path, so the app keeps its own
 * sign-in route and search param and the router checks them:
 *
 * ```ts
 * beforeLoad: async ({ location, params }) => ({
 *   user: await requireSession(location, (returnTo) =>
 *     redirect({ to: "/$locale/sign-in", params, search: { redirect: returnTo } }),
 *   ),
 * }),
 * ```
 *
 * The sign-in page reads the path back through `returnPath`. A layout route
 * with this in its `beforeLoad` protects every page under it.
 */
export async function requireSession(
  location: Pick<ParsedLocation, "href">,
  signIn: (returnTo: string) => unknown,
): Promise<SessionUser> {
  const user = await getSession();
  if (!user) throw signIn(location.href);
  return user;
}
