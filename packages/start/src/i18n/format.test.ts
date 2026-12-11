import { describe, expect, it, vi } from "vitest";
import type { Locale } from "./config";
import { LOCALES } from "./config";
import { getFormatters } from "./format";
import { resolveLocale } from "./resolve";

// `Intl` formats in any language, so these cases fix their own instead of
// depending on the ones start.config.ts happens to declare.
const formattersIn = (language: string) => getFormatters(language as Locale);
const en = formattersIn("en");
const sv = formattersIn("sv");

describe("getFormatters", () => {
  it("defaults to the active locale", () => {
    for (const locale of LOCALES) {
      vi.mocked(resolveLocale).mockReturnValue(locale);

      expect(getFormatters()).toBe(getFormatters(locale));
    }
  });

  it("returns the same formatters for a locale every time", () => {
    expect(formattersIn("en")).toBe(en);
  });
});

describe("number", () => {
  it("groups digits the way the locale does", () => {
    expect(en.number(12345.5)).toBe("12,345.5");
    expect(sv.number(12345.5)).toBe("12 345,5");
  });

  it("passes options through", () => {
    expect(en.number(0.25, { style: "percent" })).toBe("25%");
  });
});

describe("date", () => {
  const date = new Date(2026, 9, 16);

  it("defaults to the medium date style", () => {
    expect(en.date(date)).toBe("Oct 16, 2026");
    expect(sv.date(date)).toBe("16 okt. 2026");
  });

  it("passes options through", () => {
    expect(sv.date(date, { dateStyle: "long" })).toBe("16 oktober 2026");
  });
});

describe("relative", () => {
  const now = new Date("2026-10-16T12:00:00Z");
  const ago = (ms: number) => new Date(now.getTime() - ms);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;

  it("says now for anything under a minute", () => {
    expect(en.relative(ago(59_000), { now })).toBe("now");
    expect(sv.relative(ago(59_000), { now })).toBe("nu");
  });

  it("uses the largest unit that fits", () => {
    expect(en.relative(ago(5 * minute), { now })).toBe("5 minutes ago");
    expect(en.relative(ago(3 * hour), { now })).toBe("3 hours ago");
    expect(en.relative(ago(day), { now })).toBe("yesterday");
    expect(en.relative(ago(14 * day), { now })).toBe("2 weeks ago");
    expect(en.relative(ago(400 * day), { now })).toBe("last year");
  });

  it("does not round up into the next unit", () => {
    expect(en.relative(ago(59.9 * minute), { now })).toBe("59 minutes ago");
  });

  it("handles the future", () => {
    expect(sv.relative(new Date(now.getTime() + 2 * hour), { now })).toBe(
      "om 2 timmar",
    );
  });

  it("measures from the current time by default", () => {
    expect(en.relative(new Date())).toBe("now");
  });
});

describe("plural", () => {
  const posts = {
    one: (n: string) => `${n} post`,
    other: (n: string) => `${n} posts`,
  };

  it("picks the form for the count's category", () => {
    expect(en.plural(1, posts)).toBe("1 post");
    expect(en.plural(0, posts)).toBe("0 posts");
    expect(en.plural(2, posts)).toBe("2 posts");
  });

  it("formats the count for the locale", () => {
    expect(en.plural(1234, posts)).toBe("1,234 posts");
  });

  it("falls back to other for a category left out", () => {
    expect(sv.plural(1, { other: (n) => `${n} inlägg` })).toBe("1 inlägg");
  });

  it("puts the formatted count in place of every # in a string form", () => {
    const forms = { one: "# post", other: "# posts, # in all" };

    expect(en.plural(1, forms)).toBe("1 post");
    expect(en.plural(1234, forms)).toBe("1,234 posts, 1,234 in all");
    expect(sv.plural(1234, { other: "# inlägg" })).toBe("1\u00a0234 inlägg");
  });

  it("shows a string form without # as written", () => {
    expect(en.plural(1, { one: "a post", other: "# posts" })).toBe("a post");
  });
});
