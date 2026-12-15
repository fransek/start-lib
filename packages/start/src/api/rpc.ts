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
      // A rejection rather than a throw, so `resultOf` returns it as the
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
 * The part of an `RpcClient` under `/api`, where the app's controllers are.
 * An app with no `/api` routes, such as the bare `Hono` an unregistered
 * `AppType` falls back to, gets the whole client.
 */
export type ApiClient<T extends Hono<any, any, any>> =
  RpcClient<T> extends { api: infer TApi } ? TApi : RpcClient<T>;

/**
 * A typed RPC client for a Hono app served by this application, calling it
 * through `fetchApi`, rooted at `/`. The application's own client is `api`;
 * this is for the package's own controllers, which are typed apart from
 * `AppType`.
 */
export function createRpcClient<T extends Hono<any, any, any>>(): RpcClient<T> {
  return hc<T>("/", {
    fetch: fetchApi,
    // `/api` paths carry no locale; see `LOCALE_HEADER`.
    headers: () => ({ [LOCALE_HEADER]: getLocale() }),
  });
}

// Generic so the cast survives: `api` is a key of the client only once the
// application registers its `AppType`, which the package never sees.
function apiOf<T extends Hono<any, any, any>>(client: RpcClient<T>) {
  return (client as { api: ApiClient<T> }).api;
}

/**
 * Typed RPC client for the app's own Hono API, rooted at `/api` so a call
 * reads `api.todos.$get()`: routes, params and responses are inferred from
 * `AppType`, so a controller change is a type error at every call site. Pair
 * calls with `resultOf` to get a `Result`.
 *
 * It works on both sides, which is what lets a module's loader be one of its
 * API client functions: see `fetchApi`.
 */
// Annotated so the declaration keeps naming `AppType`, which the application
// registers, instead of the type it had when the package was built.
export const api: ApiClient<AppType> = apiOf<AppType>(createRpcClient());
