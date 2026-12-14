import { describe, expect, it } from "vitest";
import config from "../app/config";
import { DEFAULT_LOCALE } from "../i18n/config";
import { buildManifest, manifestHandler } from "./manifest";

const icons = [{ src: "/icon-192.png", sizes: "192x192" }];

describe("buildManifest", () => {
  it("names the app from the config in the default locale", () => {
    const manifest = buildManifest({ icons });
    expect(manifest.name).toBe(config.name[DEFAULT_LOCALE]);
    expect(manifest.short_name).toBe(config.shortName);
    expect(manifest.start_url).toBe("/");
  });

  it("defaults the icon type to PNG", () => {
    expect(buildManifest({ icons }).icons).toEqual([
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ]);
  });

  it("defaults both colours to the browser colour", () => {
    const manifest = buildManifest({ icons });
    expect(manifest.theme_color).toBe(config.theme.browserColor.light);
    expect(manifest.background_color).toBe(manifest.theme_color);
  });

  it("keeps the colours it is given", () => {
    const manifest = buildManifest({
      icons,
      themeColor: "#000",
      backgroundColor: "#111",
    });
    expect(manifest.theme_color).toBe("#000");
    expect(manifest.background_color).toBe("#111");
  });
});

describe("manifestHandler", () => {
  it("serves the manifest as JSON", async () => {
    const response = manifestHandler({ icons })();
    expect(response.headers.get("content-type")).toBe(
      "application/manifest+json",
    );
    expect(await response.json()).toEqual(buildManifest({ icons }));
  });
});
