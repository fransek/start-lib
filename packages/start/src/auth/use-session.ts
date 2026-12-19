import { getRouteApi, rootRouteId } from "@tanstack/react-router";
import { sessionFromContext } from "./root-route";
import type { SerializedSessionUser } from "./session";

const rootRoute = getRouteApi(rootRouteId);

/**
 * The signed-in user, or `null`.
 *
 * Read from the root route's context, which `createRootRoute` fills, rather than
 * from the browser auth client, so the server and the client's first render
 * agree on who is asking — the client's own store is empty until its session
 * request lands, which is a race against hydration. It also means there is no
 * pending state to render around: by the time anything renders, this is known.
 *
 * The session the server resolved is what the router holds, so a sign-in or
 * sign-out has to call `useReloadSession` for this to catch up.
 */
export function useSession(): SerializedSessionUser | null {
  return rootRoute.useRouteContext({ select: sessionFromContext });
}
