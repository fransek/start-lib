import { afterEach, describe, expect, it, vi } from "vitest";
import config from "../app/config";
import { DEFAULT_LOCALE, LOCALES } from "../i18n/config";
import { OTHER_LOCALE, perLocale } from "../i18n/testing";
import { seo } from "./seo";
import { buildRobots, buildSitemap } from "./sitemap";

const origin = "https://example.com";
const at = (pathname: string) => ({
  match: { pathname, context: { origin } },
});
const page = {
  title: perLocale((locale) => `Title (${locale})`),
  description: perLocale((locale) => `Description (${locale})`),
};
const peopleIn = (locale: string) =>
  locale === DEFAULT_LOCALE ? `${origin}/people` : `${origin}/${locale}/people`;

describe("seo", () => {
  it("links the canonical and an alternate for every locale", () => {
    const { links } = seo(at(`/${DEFAULT_LOCALE}/people`), page);
    expect(links).toEqual([
      { rel: "canonical", href: `${origin}/people` },
      ...LOCALES.map((locale) => ({
        rel: "alternate",
        hrefLang: locale,
        href: peopleIn(locale),
      })),
      { rel: "alternate", hrefLang: "x-default", href: `${origin}/people` },
    ]);
  });

  it.runIf(OTHER_LOCALE)(
    "makes another locale's page its own canonical",
    () => {
      const { links } = seo(at(`/${OTHER_LOCALE}/people`), page);
      expect(links[0].href).toBe(peopleIn(OTHER_LOCALE));
    },
  );

  it("leaves the prefix off the default locale's URLs", () => {
    expect(seo(at(`/${DEFAULT_LOCALE}/people`), page).links[0].href).toBe(
      `${origin}/people`,
    );
    expect(seo(at(`/${DEFAULT_LOCALE}`), page).links[0].href).toBe(
      `${origin}/`,
    );
  });

  it.runIf(OTHER_LOCALE)("gives the home page no trailing slash", () => {
    const { links } = seo(at(`/${OTHER_LOCALE}/`), page);
    expect(links[0].href).toBe(`${origin}/${OTHER_LOCALE}`);
  });

  it("emits title, description, Open Graph and Twitter tags", () => {
    const { meta } = seo(at(`/${DEFAULT_LOCALE}/people`), page);
    const title = `Title (${DEFAULT_LOCALE}) | ${config.name[DEFAULT_LOCALE]}`;
    expect(meta).toContainEqual({ title });
    expect(meta).toContainEqual({
      name: "description",
      content: `Description (${DEFAULT_LOCALE})`,
    });
    expect(meta).toContainEqual({ name: "twitter:title", content: title });
  });

  it("adds robots noindex only when asked", () => {
    const noindex = { name: "robots", content: "noindex" };
    expect(seo(at("/people"), page).meta).not.toContainEqual(noindex);
    expect(seo(at("/people"), { ...page, noindex: true }).meta).toContainEqual(
      noindex,
    );
  });

  it.runIf(OTHER_LOCALE)("picks the text for the pathname's locale", () => {
    expect(seo(at(`/${OTHER_LOCALE}/people`), page).meta).toContainEqual({
      title: `Title (${OTHER_LOCALE}) | ${config.name[OTHER_LOCALE]}`,
    });
  });

  it("falls back to the default locale for an unknown one", () => {
    expect(seo(at("/xx/people"), page).links[0].href).toBe(`${origin}/people`);
  });
});

describe("seo with an ogImage", () => {
  afterEach(() => {
    vi.doUnmock("../app/config");
    vi.resetModules();
  });

  const seoWithImage = async (ogImage: string | undefined) => {
    vi.resetModules();
    vi.doMock("../app/config", () => ({ default: { ...config, ogImage } }));
    const fresh = await import("./seo");
    return fresh.seo(at(`/${DEFAULT_LOCALE}/people`), page).meta;
  };

  it("leaves the image out and keeps the small card without one", async () => {
    const meta = await seoWithImage(undefined);
    expect(meta).toContainEqual({ name: "twitter:card", content: "summary" });
    expect(meta).not.toContainEqual(
      expect.objectContaining({ property: "og:image" }),
    );
  });

  it("resolves a path against the origin for a large card", async () => {
    const meta = await seoWithImage("/og.png");
    const image = `${origin}/og.png`;
    expect(meta).toContainEqual({ property: "og:image", content: image });
    expect(meta).toContainEqual({ name: "twitter:image", content: image });
    expect(meta).toContainEqual({
      name: "twitter:card",
      content: "summary_large_image",
    });
  });

  it("keeps an absolute URL as it is", async () => {
    const image = "https://cdn.example.org/og.png";
    expect(await seoWithImage(image)).toContainEqual({
      property: "og:image",
      content: image,
    });
  });
});

describe("sitemap", () => {
  it("has an entry per locale and path, each with every alternate", () => {
    const xml = buildSitemap(origin, ["/", "/people"]);
    expect(xml.match(/<url>/g)).toHaveLength(2 * LOCALES.length);
    expect(xml).toContain(`<loc>${origin}/</loc>`);
    for (const locale of LOCALES) {
      expect(xml).toContain(`<loc>${peopleIn(locale)}</loc>`);
      expect(xml.match(new RegExp(`hreflang="${locale}"`, "g"))).toHaveLength(
        2 * LOCALES.length,
      );
    }
  });

  it("points robots.txt at the sitemap", () => {
    expect(buildRobots(origin)).toContain(`Sitemap: ${origin}/sitemap.xml`);
  });
});
