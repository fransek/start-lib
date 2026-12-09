import type { LocationRewrite } from "@tanstack/react-router";
import {
  DEFAULT_LOCALE,
  getPathLocale,
  isDefaultLocale,
  isLocalizedPath,
  stripPathLocale,
} from "./config";

/**
 * Lets the default locale go without a prefix in the address bar while every
 * page route keeps matching under `/$locale`: a path with no prefix is read as
 * the default locale's, and the default locale's prefix is dropped from every
 * URL the router writes. Routes, links and `useLocale` never see the
 * difference.
 */
export const localeRewrite: LocationRewrite = {
  input: ({ url }) => {
    if (isLocalizedPath(url.pathname) && !getPathLocale(url.pathname)) {
      url.pathname = `/${DEFAULT_LOCALE}${url.pathname === "/" ? "" : url.pathname}`;
    }
    return url;
  },
  output: ({ url }) => {
    if (isDefaultLocale(getPathLocale(url.pathname))) {
      url.pathname = stripPathLocale(url.pathname);
    }
    return url;
  },
};
