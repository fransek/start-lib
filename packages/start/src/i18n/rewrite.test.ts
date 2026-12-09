import { describe, expect, it } from "vitest";
import { DEFAULT_LOCALE, LOCALES } from "./config";
import { localeRewrite } from "./rewrite";
import { OTHER_LOCALE } from "./testing";

const input = (path: string) =>
  localeRewrite.input!({ url: new URL(path, "http://localhost") }) as URL;
const output = (path: string) =>
  localeRewrite.output!({ url: new URL(path, "http://localhost") }) as URL;

describe("localeRewrite input", () => {
  it("reads an unprefixed path as the default locale's", () => {
    expect(input("/").pathname).toBe(`/${DEFAULT_LOCALE}`);
    expect(input("/people/1").pathname).toBe(`/${DEFAULT_LOCALE}/people/1`);
  });

  it("keeps the search and hash", () => {
    expect(input("/?scope=following#top").href).toBe(
      `http://localhost/${DEFAULT_LOCALE}?scope=following#top`,
    );
  });

  it("leaves a prefixed path alone", () => {
    for (const locale of LOCALES) {
      expect(input(`/${locale}/people`).pathname).toBe(`/${locale}/people`);
    }
  });

  it("leaves server routes and static files alone", () => {
    expect(input("/api/feed").pathname).toBe("/api/feed");
    expect(input("/robots.txt").pathname).toBe("/robots.txt");
  });
});

describe("localeRewrite output", () => {
  it("drops the default locale's prefix", () => {
    expect(output(`/${DEFAULT_LOCALE}`).pathname).toBe("/");
    expect(output(`/${DEFAULT_LOCALE}/people?page=2`).href).toBe(
      "http://localhost/people?page=2",
    );
  });

  it.runIf(OTHER_LOCALE)("keeps every other locale's prefix", () => {
    expect(output(`/${OTHER_LOCALE}/people`).pathname).toBe(
      `/${OTHER_LOCALE}/people`,
    );
  });
});
