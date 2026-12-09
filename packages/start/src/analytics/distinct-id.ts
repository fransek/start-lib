import { getRequestContext } from "../request/context";

// Apart from `cookie.ts`, which reports a bad cookie as an `AppError`: reading
// the id is part of reporting any `AppError`, so importing it from there made
// `error/error` and `analytics/cookie` import each other.

/**
 * The current request's PostHog distinct id, or `undefined` for an anonymous
 * visitor, an unreadable cookie or no request at all.
 */
export function getDistinctId() {
  return getRequestContext()?.distinctId();
}
