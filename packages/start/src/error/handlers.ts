import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import type { HTTPResponseError } from "hono/types";
import { ERROR_ID_HEADER } from "../analytics/middleware";
import {
  mapErrorTypeToStatus,
  mapStatusToErrorType,
} from "../api/communication";
import { AppError } from "./error";

export const errorHandler = (err: Error | HTTPResponseError, c: Context) => {
  const isHTTPException = err instanceof HTTPException;

  // An `HTTPException` is Hono refusing the request (malformed JSON, a
  // cross-site form post), which anyone can cause, so it takes its type's
  // severity. Anything else escaped a layer that should have returned it.
  const appError = AppError.fromInternal(
    err,
    isHTTPException ? mapStatusToErrorType(err.status) : AppError.Type.SERVICE,
    {
      description: "Processing request",
      severity: isHTTPException ? undefined : AppError.Severity.CRITICAL,
      context: { method: c.req.method, path: c.req.path },
    },
  );

  const status = isHTTPException
    ? err.status
    : mapErrorTypeToStatus(appError.type);

  // The header `jsonResponse` sets, so a thrown error correlates like a
  // returned one — without it every one reports `errorId: null`.
  c.res.headers.set(ERROR_ID_HEADER, appError.id);
  return c.json(appError.response(), status);
};

export const notFoundHandler = (c: Context) => {
  const appError = new AppError("Not Found", AppError.Type.NOT_FOUND, {
    description: "Routing request",
    context: { method: c.req.method, path: c.req.path },
    // Routine, and the `api_request` event already carries the status and id.
    disableLogging: true,
  });

  c.res.headers.set(ERROR_ID_HEADER, appError.id);
  return c.json(appError.response(), mapErrorTypeToStatus(appError.type));
};

/** For `bodyLimit`, which stops reading the body once it passes the limit. */
export const payloadTooLargeHandler = (c: Context) => {
  const appError = new AppError(
    "Request body too large",
    AppError.Type.PAYLOAD_TOO_LARGE,
    {
      description: "Reading request body",
      context: { method: c.req.method, path: c.req.path },
    },
  );

  c.res.headers.set(ERROR_ID_HEADER, appError.id);
  return c.json(appError.response(), mapErrorTypeToStatus(appError.type));
};
