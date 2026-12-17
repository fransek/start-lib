import { getGlobalStartContext } from "@tanstack/react-start";
import type { ResultAsync } from "evercatch";
import { Result } from "evercatch";
import type { ApiFetch } from "../api/in-process";
import type { AuthSession } from "../auth/session";
import type { AppError } from "../error/error";
import type { Locale } from "../i18n/config";

/**
 * Everything the server knows about the request being handled, and the one
 * place request-scoped data is read from. Built by `createRequestContext`.
 *
 * The derived values are functions rather than getters: TanStack copies the
 * context with `Object.keys` before the router sees it, which would run every
 * getter up front. Each one is worked out on its first call and kept for the
 * rest of the request.
 */
export type RequestContext = {
  requestId: string;
  /** Vercel's id for the request, which its runtime logs are searched by. */
  vercelId?: string;
  /** The API in this process, for the RPC client on the server; see `@fransek/start/api/rpc`. */
  fetchApi: ApiFetch;
  /** Promises shared within this request; see `memoize`. */
  memo: Map<object, Map<string, Promise<unknown>>>;
  /** The CSP nonce of this response; see `@fransek/start/security/document-nonce`. */
  nonce: string;
  /** Read through `getLocale`; see `localeFromRequest`. */
  locale: () => Locale;
  /** Read through `getOrigin`; see `originFromRequest`. */
  origin: () => string;
  /** Read through `getDistinctId`; see `distinctIdFromRequest`. */
  distinctId: () => string | undefined;
  /** Read through `getAuthSession`, `getUser` or `requireUser`; see `sessionFromRequest`. */
  session: () => ResultAsync<AuthSession | null, AppError>;
};

declare module "@tanstack/react-router" {
  interface Register {
    server: {
      requestContext: RequestContext;
    };
  }
}

declare module "@tanstack/react-start" {
  interface Register {
    server: {
      requestContext: RequestContext;
    };
  }
}

/**
 * The current request's context, or `undefined` where there is none — the
 * browser, a unit test, a script, or a request middleware, which is handed the
 * context as an argument instead.
 *
 * `getGlobalStartContext` throws off-request rather than returning nothing, and
 * the throw is swallowed here. Reporting it is not an option: `AppError`'s
 * constructor reads the request id through this, so building an `AppError`
 * here would re-enter and overflow the stack.
 */
export function getRequestContext(): RequestContext | undefined {
  return Result.tryOr(() => getGlobalStartContext(), undefined);
}
