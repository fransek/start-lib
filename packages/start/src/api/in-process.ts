/** What the app's own API is served by: `app.fetch` from `#/server/app`. */
export type ServeApi = (request: Request) => Response | Promise<Response>;

/** A `fetch` that answers from the API in this process. */
export type ApiFetch = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

// A set of the requests themselves rather than a header: a header is something
// any caller can send, and analytics skips what this marks.
const inProcessRequests = new WeakSet<Request>();

/**
 * A `fetch` that hands a request to the API in this process, made once by
 * `src/server.ts` and used by the RPC client on the server. A route loader runs
 * on the server during SSR and in the browser after it, so this is what lets
 * the same `client.api.<module>.$get()` serve both: over HTTP in the browser,
 * as a function call here.
 *
 * Relative URLs resolve against the page request being served, which
 * `currentRequest` reads at call time. No headers are copied from it: the
 * controller runs inside that request's context, and request data is read
 * from the request context, so the session, the locale and the request id are
 * the page's without being passed along.
 */
export function createInProcessFetch(
  serve: ServeApi,
  currentRequest: () => Request,
): ApiFetch {
  return async (input, init) => {
    const incoming = currentRequest();
    const request = new Request(
      input instanceof Request ? input : new URL(input, incoming.url),
      init,
    );
    inProcessRequests.add(request);
    return await serve(request);
  };
}

/**
 * Whether the API is serving a call made in this process, during SSR, rather
 * than one that arrived over the network.
 */
export const isInProcessRequest = (request: Request) =>
  inProcessRequests.has(request);
