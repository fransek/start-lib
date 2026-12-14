import { followSystemTheme } from "@fransek/start/theme";
import { useStore } from "dharma-react/useStore";
import { useEffect } from "react";
import { headerStore, loadThemeMode } from "./store";

/**
 * Loads the stored theme mode and, while it is "auto", follows the system
 * theme. The toggles read and set the mode through `headerStore`.
 *
 * Called once by the header rather than by each toggle: the desktop bar and
 * the mobile drawer both render one, and two would each subscribe to the
 * system theme.
 */
export function useThemeMode() {
  const mode = useStore(headerStore, (state) => state.themeMode);

  useEffect(loadThemeMode, []);

  useEffect(() => (mode === "auto" ? followSystemTheme() : undefined), [mode]);
}
