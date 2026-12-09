import { createIsomorphicFn } from "@tanstack/react-start";
import type { Hono } from "hono";
import { hc } from "hono/client";
import type { AppType } from "../app/register";
import { LOCALE_HEADER } from "../i18n/config";
import { getLocale } from "../i18n/translation";
import { getRequestContext } from "../request/context";

/**
 * In the browser the network; on the server the API in this process, through
 * the fetch `src/server.ts` put on the request context. A route loader runs in
 * both places, and an HTTP request from the server to itself would leave the
 * function, and the region, only to come back.
 */
const fetchApi = createIsomorphicFn()
  .server((input: string | URL | Request, init?: RequestInit) => {
    const fetchInProcess = getRequestContext()?.fetchApi;
    if (!fetchInProcess) {
      // A rejection rather than a throw, so `invokeRPC` returns it as the
      // `NETWORK` failure it reports any request that never completed as.
      return Promise.reject(
        new Error("The API was called on the server outside a request"),
      );
    }
    return fetchInProcess(input, init);
  })
  .client((input: string | URL | Request, init?: RequestInit) =>
    fetch(input, init),
  );

export type RpcClient<T extends Hono<any, any, any>> = ReturnType<
  typeof hc<T, "/">
>;

/**
 * A typed RPC client for a Hono app served by this application, calling it
 * through `fetchApi`. The application's own client is `client`; this is for
 * the package's own controllers, which are typed apart from `AppType`.
 */
export function createRpcClient<T extends Hono<any, any, any>>(): RpcClient<T> {
  return hc<T>("/", {
    fetch: fetchApi,
    // `/api` paths carry no locale; see `LOCALE_HEADER`.
    headers: () => ({ [LOCALE_HEADER]: getLocale() }),
  });
}

/**
 * Typed RPC client for the app's own Hono API: routes, params and responses are
 * inferred from `AppType`, so a controller change is a type error at every call
 * site. Pair calls with `invokeRPC` to get a `Result`.
 *
 * It works on both sides, which is what lets a module's loader be one of its
 * API client functions: see `fetchApi`.
 */
// Annotated so the declaration keeps naming `AppType`, which the application
// registers, instead of the type it had when the package was built.
export const client: RpcClient<AppType> = createRpcClient<AppType>();
