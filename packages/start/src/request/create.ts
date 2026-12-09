import { distinctIdFromRequest } from "../analytics/cookie";
import type { ApiFetch } from "../api/in-process";
import { userFromRequest } from "../auth/session";
import { localeFromRequest } from "../i18n/resolve";
import { createNonce } from "../security/nonce";
import { originFromRequest } from "../seo/origin";
import type { RequestContext } from "./context";

function once<T>(compute: () => T): () => T {
  let state: { value: T } | undefined;
  return () => {
    state ??= { value: compute() };
    return state.value;
  };
}

/**
 * The context for one incoming request, built by `src/server.ts` before
 * TanStack Start sees the request. Server-only.
 *
 * Every derived value is computed from `request` on first use, so a request
 * that never asks for the session never queries for it. The API's in-process
 * calls during server rendering run inside the page's context, so they see the
 * page's values rather than deriving their own.
 */
export function createRequestContext(
  request: Request,
  { fetchApi }: { fetchApi: ApiFetch },
): RequestContext {
  return {
    requestId: crypto.randomUUID(),
    vercelId: request.headers.get("x-vercel-id") ?? undefined,
    fetchApi,
    memo: new Map(),
    nonce: createNonce(),
    locale: once(() => localeFromRequest(request)),
    origin: once(() => originFromRequest(request)),
    // An unreadable cookie is reported once, not on every capture that asks.
    distinctId: once(() => distinctIdFromRequest(request)),
    user: once(() => userFromRequest(request)),
  };
}
