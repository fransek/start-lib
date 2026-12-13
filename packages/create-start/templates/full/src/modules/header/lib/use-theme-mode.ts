import type { ThemeMode } from "@fransek/start/config";
import {
  applyThemeMode,
  followSystemTheme,
  readStoredThemeMode,
  writeStoredThemeMode,
} from "@fransek/start/theme";
import { useEffect, useState } from "react";

/**
 * The visitor's colour theme, applied to the page and kept in storage.
 *
 * Held once by the header rather than by each toggle: the desktop and mobile
 * menus both render one, and a toggle holding its own mode would go stale
 * when the other changed it, and keep following the system theme after the
 * visitor had picked another.
 */
export function useThemeMode() {
  // Unknown until mounted: the server cannot read the visitor's storage, and
  // guessing would render a pressed item that hydration then contradicts.
  const [mode, setMode] = useState<ThemeMode | null>(null);

  useEffect(() => setMode(readStoredThemeMode()), []);

  useEffect(() => {
    if (!mode) return;
    applyThemeMode(mode);
    return mode === "auto" ? followSystemTheme() : undefined;
  }, [mode]);

  function changeMode(next: ThemeMode) {
    writeStoredThemeMode(next);
    setMode(next);
  }

  return [mode, changeMode] as const;
}
