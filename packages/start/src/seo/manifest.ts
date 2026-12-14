import config from "../app/config";
import { DEFAULT_LOCALE } from "../i18n/config";

export interface ManifestIcon {
  /** A path under `public/`, such as `/web-app-manifest-192x192.png`. */
  src: string;
  /** `192x192`; browsers want at least a 192 and a 512 to offer an install. */
  sizes: string;
  /** Default: `image/png`. */
  type?: string;
  /** `maskable` for an icon with a safe zone the platform may crop to a shape. */
  purpose?: "any" | "maskable" | "monochrome";
}

export interface ManifestOptions {
  /**
   * The icons, which the package cannot supply: they are the application's own
   * files in `public/`.
   */
  icons: readonly ManifestIcon[];
  /**
   * The colour of the installed app's title bar. Default: the config's
   * `theme.browserColor` for its `defaultMode`, light when that is `auto`.
   */
  themeColor?: string;
  /** The splash screen's colour while the app starts. Default: `themeColor`. */
  backgroundColor?: string;
  /** Default: `standalone`. */
  display?: "fullscreen" | "standalone" | "minimal-ui" | "browser";
}

function defaultThemeColor() {
  const { defaultMode, browserColor } = config.theme;
  return defaultMode === "dark" ? browserColor.dark : browserColor.light;
}

/**
 * The web app manifest, named from the config. One manifest serves every
 * locale, since an installed app keeps a single name: the default locale's.
 */
export function buildManifest({
  icons,
  themeColor = defaultThemeColor(),
  backgroundColor = themeColor,
  display = "standalone",
}: ManifestOptions) {
  return {
    name: config.name[DEFAULT_LOCALE],
    short_name: config.shortName,
    id: "/",
    start_url: "/",
    display,
    theme_color: themeColor,
    background_color: backgroundColor,
    icons: icons.map(({ type = "image/png", ...icon }) => ({ ...icon, type })),
  };
}

/**
 * A `GET` handler for `src/routes/site[.]webmanifest.ts`. A route rather than a
 * static file so the name and colours stay those in `start.config.ts`.
 */
export function manifestHandler(options: ManifestOptions) {
  const body = JSON.stringify(buildManifest(options));
  return () =>
    new Response(body, {
      headers: {
        "Content-Type": "application/manifest+json",
        // Each fetch would otherwise invoke a function, where a static file
        // would not. The body changes only on deploy.
        "Cache-Control": "public, s-maxage=3600",
      },
    });
}
