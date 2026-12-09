import { Result } from "evercatch";
import { parse } from "hono/utils/cookie";
import { AppError } from "../error/error";
import { getRequestContext } from "../request/context";
import { POSTHOG_KEY } from "./config";

// Every failure here is created with `disableDistinctId`, because looking the
// distinct id up is what failed: `AppError` reports itself from its constructor,
// and reporting asks for the id — which overflowed the stack and made every
// request with an unreadable PostHog cookie a 500. The errors are still logged and
// captured; only the id they are captured under is dropped.

const COOKIE_NAME = `ph_${POSTHOG_KEY}_posthog`;

/**
 * The visitor's PostHog distinct id, or `undefined` for one without the cookie
 * — a first visit, a browser blocking PostHog, a script, or PostHog not
 * configured at all. That is an anonymous visitor rather than a failure, so it
 * is not reported. A cookie that is there but unreadable is reported, and the
 * visitor is anonymous too: nothing that asks for the id can do better.
 *
 * Derives the request context's `distinctId`; read it through `getDistinctId`.
 */
export function distinctIdFromRequest(request: Request) {
  const header = request.headers.get("cookie");
  const cookie = header ? parse(header, COOKIE_NAME)[COOKIE_NAME] : undefined;
  if (!cookie) return undefined;

  return Result.tryOr(
    () => {
      const id: unknown = JSON.parse(cookie).distinct_id;
      if (typeof id !== "string" || !id) {
        throw new Error("PostHog cookie has no distinct_id");
      }
      return id;
    },
    undefined,
    // Reported as it is built.
    (e) =>
      AppError.from(e, AppError.Type.SERVICE, {
        description: "Parsing PostHog cookie",
        severity: AppError.Severity.WARNING,
        context: { cookie },
        disableDistinctId: true,
      }),
  );
}

/**
 * The current request's PostHog distinct id, or `undefined` for an anonymous
 * visitor, an unreadable cookie or no request at all.
 */
export function getDistinctId() {
  return getRequestContext()?.distinctId();
}
