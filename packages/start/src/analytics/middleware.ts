import { waitUntil } from "@vercel/functions";
import type { Context, Next } from "hono";
import { routePath } from "hono/route";
import { ERROR_ID_HEADER, REQUEST_ID_HEADER } from "../api/headers";
import { isInProcessRequest } from "../api/in-process";
import { getRequestId } from "../api/utils";
import { phServerClient } from "./client";
import { getDistinctId } from "./distinct-id";
import { maskUrl } from "./url";

export { ERROR_ID_HEADER, REQUEST_ID_HEADER };
const AUTH_PATH = "/api/auth/";

export async function analyticsMiddleware(c: Context, next: Next) {
  // Server rendering calls the API in-process for every loader on the page, and
  // recording those would spend the PostHog quota on plumbing. The page view is
  // the event there, and a failure still reports itself as an `AppError`.
  if (isInProcessRequest(c.req.raw)) return next();
  const requestId = getRequestId() ?? crypto.randomUUID();
  c.res.headers.set(REQUEST_ID_HEADER, requestId);
  const start = performance.now();

  await next();

  const ms = Math.round(performance.now() - start);
  const route = routePath(c);
  // Better Auth carries live credentials in its paths and queries: the emailed
  // reset link is `/api/auth/reset-password/<token>`, and the token still works
  // until the form posts, so anyone reading PostHog could take the account over.
  // Its route pattern says which endpoint it was without saying anything more.
  const path = c.req.path.startsWith(AUTH_PATH) ? route : c.req.path;
  const url = new URL(c.req.url);
  url.pathname = path;

  waitUntil(
    phServerClient.captureImmediate({
      event: "api_request",
      distinctId: getDistinctId(),
      properties: {
        ms,
        route,
        path,
        url: maskUrl(url),
        endpoint: `${c.req.method} ${route}`,
        method: c.req.method,
        status: c.res.status,
        ok: c.res.status < 400,
        success: c.res.status < 500,
        errorId: c.res.headers.get(ERROR_ID_HEADER),
        requestId,
      },
    }),
  );
}
