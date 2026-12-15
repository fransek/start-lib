import { ResultAsync } from "evercatch";
import { invokeRPC } from "../api/communication";
import { createRpcClient } from "../api/rpc";
import { cachePromises } from "../cache/cache";
import type { SessionApp } from "./session-controller";

const client = createRpcClient<SessionApp>();

/**
 * How long the browser reuses a session it has asked for, in ms. Long enough
 * that a preload on hover and the navigation that follows make one request.
 * Short because a session can also end somewhere this browser does not hear
 * about, and the header would go on showing the user until this ran out.
 */
const SESSION_MAX_AGE_MS = 60 * 1000;

// Cleared by `clearPromiseCaches`, which `useReloadSession` calls whenever the
// session changes, so a cached session never outlives the one this browser had. Failures are
// not kept: `getSession` would turn them into a cached "signed out".
const loadSession = cachePromises(() => invokeRPC(client.api.session.$get()), {
  maxAge: SESSION_MAX_AGE_MS,
  shouldCache: ([error]) => !error,
});

/**
 * The signed-in user, or `null`, resolved by the server so the first render
 * knows.
 *
 * The browser auth client cannot answer this during SSR — its store is empty
 * and its fetch is skipped server-side — so anything rendered from it disagreed
 * with the HTML the server sent, and React threw a hydration mismatch.
 * `sessionRoute` loads this into root router context instead, and both route
 * guards and `useSession` read it on both sides. During SSR it is a call to the
 * API in this process; see `@fransek/start/api/rpc`.
 *
 * Any failure, the request's own included, degrades to signed-out, for the
 * reason `sessionController` gives.
 */
export async function getSession() {
  return await ResultAsync.unwrapOr(loadSession(), null);
}
