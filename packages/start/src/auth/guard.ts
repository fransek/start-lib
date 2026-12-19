import type { ParsedLocation } from "@tanstack/react-router";
import { sessionFromContext } from "./root-route";
import type { SerializedSessionUser } from "./session";

/** What a guard needs from a route's `beforeLoad` options. */
export interface GuardOptions {
  context: object;
  location: Pick<ParsedLocation, "href">;
}

/**
 * For the `beforeLoad` of a page only a signed-in visitor may open: returns
 * `{ session }` with the user, so the page and its children read it without a
 * `null` check. A signed-out visitor is sent to `signIn` instead, which builds
 * the redirect from the page they asked for, so the app keeps its own sign-in
 * route and search param and the router checks them:
 *
 * ```ts
 * beforeLoad: (options) =>
 *   requireSignedIn(options, {
 *     signIn: (returnTo) =>
 *       redirect({
 *         to: "/$locale/sign-in",
 *         params: options.params,
 *         search: { redirect: returnTo },
 *       }),
 *   }),
 * ```
 *
 * The sign-in page reads the path back through `returnPath`. A layout route
 * with this in its `beforeLoad` protects every page under it.
 */
export function requireSignedIn(
  options: GuardOptions,
  { signIn }: { signIn: (returnTo: string) => unknown },
): { session: SerializedSessionUser } {
  const session = sessionFromContext(options.context);
  if (!session) throw signIn(options.location.href);
  return { session };
}

/**
 * For the `beforeLoad` of a page only a signed-out visitor needs, such as
 * sign-in: a signed-in visitor is sent to `home` instead.
 *
 * ```ts
 * beforeLoad: (options) =>
 *   redirectSignedIn(options, {
 *     home: () => redirect({ to: "/$locale", params: options.params }),
 *   }),
 * ```
 */
export function redirectSignedIn(
  options: Pick<GuardOptions, "context">,
  { home }: { home: (session: SerializedSessionUser) => unknown },
): void {
  const session = sessionFromContext(options.context);
  if (session) throw home(session);
}
