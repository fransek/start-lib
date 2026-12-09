import { createIsomorphicFn } from "@tanstack/react-start";
import { parse } from "hono/utils/cookie";
import { getRequestContext } from "../request/context";
import { matchAcceptLanguage } from "./accept-language";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  LOCALE_HEADER,
  getPathLocale,
  isLocale,
} from "./config";

/**
 * The locale a request asks for: path prefix, then the calling page's locale
 * header (`LOCALE_HEADER`, on RPC calls), then cookie, then `Accept-Language`,
 * then the default.
 *
 * Derives the request context's `locale`; read it through `getLocale`.
 */
export function localeFromRequest(request: Request) {
  const header = request.headers.get(LOCALE_HEADER);
  const cookies = request.headers.get("cookie");
  const cookie = cookies
    ? parse(cookies, LOCALE_COOKIE)[LOCALE_COOKIE]
    : undefined;
  return (
    getPathLocale(new URL(request.url).pathname) ??
    (isLocale(header) ? header : undefined) ??
    (isLocale(cookie) ? cookie : undefined) ??
    matchAcceptLanguage(request.headers.get("accept-language")) ??
    DEFAULT_LOCALE
  );
}

/**
 * The active locale outside the router: the request context's on the server,
 * and the path prefix's in the browser, where it is the only one of
 * `localeFromRequest`'s sources there is.
 */
export const resolveLocale = createIsomorphicFn()
  .server(() => getRequestContext()?.locale() ?? DEFAULT_LOCALE)
  .client(() => getPathLocale(window.location.pathname) ?? DEFAULT_LOCALE);
