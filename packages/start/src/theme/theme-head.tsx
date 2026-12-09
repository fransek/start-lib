import { ScriptOnce } from "@tanstack/react-router";
import config from "../app/config";
import { themeInitScript } from "./theme";

/**
 * The theme's part of the document head, for the root route's shell: the
 * script that applies the stored mode before the first paint, and a
 * `theme-color` tag per scheme. Rendered directly rather than returned from a
 * route's `head`, which keeps one meta tag per name.
 */
export function ThemeHead() {
  return (
    <>
      {/* Not a bare <script>: this one carries the CSP nonce. */}
      <ScriptOnce>{themeInitScript}</ScriptOnce>
      <meta
        name="theme-color"
        media="(prefers-color-scheme: light)"
        content={config.theme.browserColor.light}
      />
      <meta
        name="theme-color"
        media="(prefers-color-scheme: dark)"
        content={config.theme.browserColor.dark}
      />
    </>
  );
}
