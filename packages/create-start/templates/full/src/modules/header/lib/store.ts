import { signOut as requestSignOut } from "@fransek/start/auth";
import type { ThemeMode } from "@fransek/start/config";
import {
  applyThemeMode,
  readStoredThemeMode,
  writeStoredThemeMode,
} from "@fransek/start/theme";
import { createStore } from "dharma-core/createStore";

export type HeaderState = {
  signingOut: boolean;
  themeMode: ThemeMode | null;
};

const initialState: HeaderState = {
  signingOut: false,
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
    /** Resolves to the failure, if any; a success leaves the reload to the caller. */
    signOut: async () => {
      set({ signingOut: true });
      const [error] = await requestSignOut();
      set({ signingOut: false });
      return error;
    },
  }),
});

export const { loadThemeMode, setThemeMode, signOut } = headerStore.actions;
