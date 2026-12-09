import { redirect, trimPathRight } from "@tanstack/react-router";
import { createMiddleware } from "@tanstack/react-start";
import {
  getCookie,
  getRequestUrl,
  setResponseHeader,
} from "@tanstack/react-start/server";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  getPathLocale,
  isDefaultLocale,
  isLocalizedPath,
  localizePath,
  stripPathLocale,
} from "./config";
import { writeLocaleCookie } from "./cookie";

/**
 * Gives every page one URL per locale: the default locale's has no prefix, and
 * every other locale's does. A request without a prefix is served in the
 * default locale unless the cookie or `Accept-Language` asks for another, in
 * which case it is redirected there. A request carrying the default locale's
 * prefix is redirected to the same path without it.
 *
 * Because an unprefixed page is only ever served when the request's locale is
 * the default locale, `getLocale` agrees with the URL on every page it renders.
 */
export const localeMiddleware = createMiddleware({ type: "request" }).server(
  ({ pathname, next, handlerType, context }) => {
    if (handlerType === "serverFn" || !isLocalizedPath(pathname)) {
      return next();
    }

    const search = getRequestUrl().search;
    const pathLocale = getPathLocale(pathname);

    if (isDefaultLocale(pathLocale)) {
      // Remembered before the redirect: the cookie is what keeps the
      // unprefixed URL from sending a visitor who asked for this locale
      // straight back to another one.
      writeLocaleCookie(DEFAULT_LOCALE);

      // Leading slashes collapsed: `/en//x` would otherwise become `//x`,
      // which is protocol-relative, and the router answers that with a 500
      // rather than redirect off-site.
      const path = "/" + stripPathLocale(pathname).replace(/^\/+/, "");
      return redirect({
        href: trimPathRight(path) + search,
        // No status: the default 307 preserves the method, where 302 would
        // rewrite a non-GET into a GET. Not permanent, since a fork can change
        // which locale is the default.
      });
    }

    const locale = context.locale();

    if (!pathLocale) {
      const vary = "Cookie, Accept-Language";

      if (!isDefaultLocale(locale)) {
        return redirect({
          href: trimPathRight(localizePath(locale, pathname)) + search,
          headers: { vary },
        });
      }

      setResponseHeader("vary", vary);
    }

    // Remember the locale the page is served in for the next visit.
    if (getCookie(LOCALE_COOKIE) !== locale) {
      writeLocaleCookie(locale);
    }

    return next();
  },
);
