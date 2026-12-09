import { createIsomorphicFn } from "@tanstack/react-start";
import { setCookie } from "@tanstack/react-start/server";
import type { Locale } from "./config";
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE } from "./config";

/**
 * Persists the locale for the next visit. Client navigations never reach the
 * server, so the browser has to write the cookie itself.
 */
export const writeLocaleCookie = createIsomorphicFn()
  .server((locale: Locale) => {
    setCookie(LOCALE_COOKIE, locale, {
      path: "/",
      maxAge: LOCALE_COOKIE_MAX_AGE,
      sameSite: "lax",
    });
  })
  .client((locale) => {
    document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax`;
  });
