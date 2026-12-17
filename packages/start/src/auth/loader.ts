import type { AnyRouter } from "@tanstack/react-router";
import { resultOf } from "../api/communication";
import { createRpcClient } from "../api/rpc";
import { cachePromises } from "../cache/cache";
import { reviveSession } from "./dates";
import type { SessionUser } from "./session";
import type { SessionApp } from "./session-controller";

const client = createRpcClient<SessionApp>();

/**
 * How long the browser reuses a session it has asked for, in ms. Long enough
 * that a preload on hover and the navigation that follows make one request.
 * Short because a session can also end somewhere this browser does not hear
 * about, and the header would go on showing the user until this ran out.
 */
const SESSION_MAX_AGE_MS = 60 * 1000;

// Cleared by `forgetSession` and `clearPromiseCaches`, which `useReloadSession`
// calls whenever the session changes, so a cached session never outlives the
// one this browser had. Failures are not kept: `getSession` would turn them into
// a cached "signed out".
const loadSession = cachePromises(() => resultOf(client.api.session.$get()), {
  maxAge: SESSION_MAX_AGE_MS,
  shouldCache: ([error]) => !error,
});

// Browser only, where there is one visitor: on the server these would be shared
// by every request. `at` is when the server answered.
let latest: { user: SessionUser | null; at: number } | undefined;
// Bumped by `forgetSession`, so an answer to a request sent before the change
// does not become `latest` after it.
let generation = 0;
// Whether the session the server rendered the page with still holds.
let renderedIsCurrent = true;

const isBrowser = () => typeof window !== "undefined";

/**
 * The signed-in user, or `null`, resolved by the server so the first render
 * knows.
 *
 * The browser auth client cannot answer this during SSR — its store is empty
 * and its fetch is skipped server-side — so anything rendered from it disagreed
 * with the HTML the server sent, and React threw a hydration mismatch.
 * `createRootRoute` puts this in the root route's context instead, and
 * `useSession` and the route guards read it there on both sides. During SSR it
 * is a call to the API in this process; see `@fransek/start/api/rpc`.
 *
 * Any failure, the request's own included, degrades to signed-out, for the
 * reason `sessionController` gives.
 */
export async function getSession() {
  const asked = generation;
  const [error, serialized] = await loadSession();
  if (error) return null;
  const user = serialized && reviveSession(serialized);
  if (isBrowser() && asked === generation) latest = { user, at: Date.now() };
  return user;
}

/**
 * The session for a navigation's root `beforeLoad`, without waiting on the
 * network unless the session has just changed.
 *
 * In the browser it answers with the last session it knows — the one the
 * server rendered the page with, until a request of its own has come back —
 * and once that is `SESSION_MAX_AGE_MS` old asks again in the background, so
 * the next navigation sees the answer. Waiting instead would hold every
 * navigation after a minute's pause on `/api/session`. Only after
 * `forgetSession` is there nothing to answer with, and then it waits.
 */
export function navigationSession():
  SessionUser | null | Promise<SessionUser | null> {
  if (!isBrowser()) return getSession();
  if (!latest && renderedIsCurrent) {
    const rendered = renderedSession();
    // As old as the page: the server looked it up to render it.
    if (rendered !== undefined) {
      latest = { user: rendered, at: performance.timeOrigin };
    }
  }
  if (!latest) return getSession();
  if (Date.now() - latest.at >= SESSION_MAX_AGE_MS) void getSession();
  return latest.user;
}

/**
 * Drops every session this browser knows, so the next `navigationSession`
 * waits for the server. `useReloadSession` calls it; an app calls that.
 */
export function forgetSession() {
  generation++;
  latest = undefined;
  renderedIsCurrent = false;
  loadSession.invalidate();
}

// The router's copy of the session, hydrated from the server's render. Read from
// the router rather than kept here because hydration does not run `beforeLoad`
// in the browser, so nothing in this package sees the value arrive.
function renderedSession(): SessionUser | null | undefined {
  const router = (globalThis as { __TSR_ROUTER__?: AnyRouter }).__TSR_ROUTER__;
  const context: unknown = router?.state.matches[0]?.context;
  if (typeof context !== "object" || context === null) return undefined;
  if (!("session" in context)) return undefined;
  return context.session as SessionUser | null;
}
