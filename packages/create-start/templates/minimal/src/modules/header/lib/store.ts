import type { ThemeMode } from "@fransek/start/config";
import {
  applyThemeMode,
  readStoredThemeMode,
  writeStoredThemeMode,
} from "@fransek/start/theme";
import { createStore } from "dharma-core/createStore";

export type HeaderState = {
  themeMode: ThemeMode | null;
};

const initialState: HeaderState = {
  // Null until loaded on the client: the server cannot read the visitor's
  // storage, and guessing would render a pressed item that hydration then
  // contradicts.
  themeMode: null,
};

export const headerStore = createStore({
  initialState,
  actions: ({ set }) => ({
    loadThemeMode: () => {
      const themeMode = readStoredThemeMode();
      applyThemeMode(themeMode);
      set({ themeMode });
    },
    setThemeMode: (themeMode: ThemeMode) => {
      applyThemeMode(themeMode);
      writeStoredThemeMode(themeMode);
      set({ themeMode });
    },
  }),
});

export const { loadThemeMode, setThemeMode } = headerStore.actions;
