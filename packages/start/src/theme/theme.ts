import config from "../app/config";
import type { ThemeMode } from "../config/config";

const STORAGE_KEY = "theme";
const MODES: readonly ThemeMode[] = ["light", "dark", "auto"];
const DARK_QUERY = "(prefers-color-scheme: dark)";

const isThemeMode = (value: unknown): value is ThemeMode =>
  MODES.includes(value as ThemeMode);

/** The mode the visitor picked, or the configured default before they have. */
export function readStoredThemeMode(): ThemeMode {
  if (typeof window === "undefined") {
    return config.theme.defaultMode;
  }

  const stored = window.localStorage.getItem(STORAGE_KEY);
  return isThemeMode(stored) ? stored : config.theme.defaultMode;
}

export function writeStoredThemeMode(mode: ThemeMode) {
  window.localStorage.setItem(STORAGE_KEY, mode);
}

/**
 * Puts the document in `mode`: the `light` or `dark` class the stylesheet
 * keys on, `data-theme` for a picked mode, `color-scheme` for native controls,
 * and the browser's own colour.
 */
export function applyThemeMode(mode: ThemeMode) {
  const prefersDark = window.matchMedia(DARK_QUERY).matches;
  const resolved = mode === "auto" ? (prefersDark ? "dark" : "light") : mode;
  const root = document.documentElement;

  root.classList.remove("light", "dark");
  root.classList.add(resolved);

  if (mode === "auto") {
    root.removeAttribute("data-theme");
  } else {
    root.setAttribute("data-theme", mode);
  }

  root.style.colorScheme = resolved;

  // The tags' `media` pick a colour by the system's scheme alone, which a
  // visitor's own choice overrides. Under `auto` both carry the system's, and
  // `followSystemTheme` reapplies whenever that changes.
  for (const meta of document.querySelectorAll<HTMLMetaElement>(
    'meta[name="theme-color"]',
  )) {
    meta.content = config.theme.browserColor[resolved];
  }
}

/**
 * Reapplies `auto` whenever the system's scheme changes, for as long as the
 * visitor has not picked one. Returns the unsubscribe, for an effect.
 */
export function followSystemTheme() {
  const media = window.matchMedia(DARK_QUERY);
  const onChange = () => applyThemeMode("auto");

  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/**
 * `applyThemeMode` for the stored mode, as a script the document runs before
 * its first paint, so a page never flashes the other scheme while it hydrates.
 * It leaves the `theme-color` tags alone: React renders those, and changing
 * them before hydration is a mismatch. `applyThemeMode` catches them up once
 * the header mounts.
 */
export const themeInitScript = `(function(){try{
var stored=localStorage.getItem(${JSON.stringify(STORAGE_KEY)});
var mode=${JSON.stringify(MODES)}.indexOf(stored)>=0?stored:${JSON.stringify(config.theme.defaultMode)};
var resolved=mode==='auto'?(matchMedia(${JSON.stringify(DARK_QUERY)}).matches?'dark':'light'):mode;
var root=document.documentElement;
root.classList.remove('light','dark');root.classList.add(resolved);
if(mode==='auto'){root.removeAttribute('data-theme')}else{root.setAttribute('data-theme',mode)}
root.style.colorScheme=resolved;
}catch(e){}})();`;
