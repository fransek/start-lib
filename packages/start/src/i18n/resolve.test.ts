import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeRequestContext } from "../request/testing";
import { DEFAULT_LOCALE, LOCALE_COOKIE, LOCALE_HEADER } from "./config";
import type * as resolveModule from "./resolve";
import { OTHER_LOCALE } from "./testing";

vi.mock("../request/context", () => ({ getRequestContext: vi.fn() }));

// vitest.setup.ts mocks `resolveLocale` globally; here it is the subject. The
// setup file has already loaded the real module, bound to the real context,
// so it is loaded again in a fresh graph that sees the mock above.
vi.resetModules();
const { getRequestContext } = await import("../request/context");
const { localeFromRequest, resolveLocale } =
  await vi.importActual<typeof resolveModule>("./resolve");

function request(path: string, headers: Record<string, string> = {}) {
  return new Request(new URL(path, "http://localhost"), { headers });
}

const cookie = (locale: string) => `${LOCALE_COOKIE}=${locale}`;

describe("localeFromRequest", () => {
  it.runIf(OTHER_LOCALE)("prefers the path prefix over everything else", () => {
    const locale = localeFromRequest(
      request(`/${OTHER_LOCALE}/about`, {
        [LOCALE_HEADER]: DEFAULT_LOCALE,
        cookie: cookie(DEFAULT_LOCALE),
        "accept-language": DEFAULT_LOCALE,
      }),
    );

    expect(locale).toBe(OTHER_LOCALE);
  });

  it.runIf(OTHER_LOCALE)(
    "takes the calling page's locale header over the cookie",
    () => {
      const locale = localeFromRequest(
        request("/api/todos", {
          [LOCALE_HEADER]: OTHER_LOCALE,
          cookie: cookie(DEFAULT_LOCALE),
        }),
      );

      expect(locale).toBe(OTHER_LOCALE);
    },
  );

  it.runIf(OTHER_LOCALE)(
    "ignores a locale header that is not a supported locale",
    () => {
      const locale = localeFromRequest(
        request("/api/todos", {
          [LOCALE_HEADER]: "xx",
          cookie: cookie(OTHER_LOCALE),
        }),
      );

      expect(locale).toBe(OTHER_LOCALE);
    },
  );

  it.runIf(OTHER_LOCALE)(
    "falls back to the cookie when the path carries no locale",
    () => {
      const locale = localeFromRequest(
        request("/about", {
          cookie: `other=1; ${cookie(OTHER_LOCALE)}`,
          "accept-language": DEFAULT_LOCALE,
        }),
      );

      expect(locale).toBe(OTHER_LOCALE);
    },
  );

  it.runIf(OTHER_LOCALE)(
    "ignores a cookie that is not a supported locale",
    () => {
      const locale = localeFromRequest(
        request("/about", {
          cookie: cookie("xx"),
          "accept-language": OTHER_LOCALE,
        }),
      );

      expect(locale).toBe(OTHER_LOCALE);
    },
  );

  it.runIf(OTHER_LOCALE)(
    "falls back to Accept-Language when there is no cookie",
    () => {
      const locale = localeFromRequest(
        request("/about", {
          "accept-language": `${OTHER_LOCALE},${DEFAULT_LOCALE};q=0.8`,
        }),
      );

      expect(locale).toBe(OTHER_LOCALE);
    },
  );

  it("falls back to the default when nothing matches", () => {
    const locale = localeFromRequest(
      request("/about", {
        cookie: cookie("xx"),
        "accept-language": "xx-ZZ,yy;q=0.8",
      }),
    );

    expect(locale).toBe(DEFAULT_LOCALE);
  });
});

describe("resolveLocale", () => {
  beforeEach(() => {
    vi.mocked(getRequestContext).mockReturnValue(undefined);
  });

  it.runIf(OTHER_LOCALE)("answers with the request context's locale", () => {
    vi.mocked(getRequestContext).mockReturnValue(
      fakeRequestContext({ locale: () => OTHER_LOCALE }),
    );

    expect(resolveLocale()).toBe(OTHER_LOCALE);
  });

  it("falls back to the default outside a request", () => {
    expect(resolveLocale()).toBe(DEFAULT_LOCALE);
  });
});
