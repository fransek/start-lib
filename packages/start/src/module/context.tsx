"use client";

import React from "react";
import type { ModuleContextValue } from "./types";

/**
 * The default is a no-op: a component outside a module has no loader to re-run,
 * but does not crash either.
 */
export const ModuleContext = React.createContext<ModuleContextValue>({
  reloadModule: () => {},
});

/** The module shell's retry, for a view that offers one of its own. */
export function useModuleContext() {
  return React.useContext(ModuleContext);
}

export function ModuleContextProvider({
  children,
  reloadModule,
}: {
  children: React.ReactNode;
  reloadModule: () => void;
}) {
  return (
    <ModuleContext.Provider value={{ reloadModule }}>
      {children}
    </ModuleContext.Provider>
  );
}
