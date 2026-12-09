import type React from "react";

/** The props every module and component accepts. */
export type ModuleProps<TElementType extends React.ElementType> = {
  className?: string;
  "data-testid"?: string;
  "data-analyticsid"?: string;
  ref?: React.Ref<React.ComponentRef<TElementType>>;
};

/**
 * `ModuleProps` plus everything the underlying element accepts, so a
 * presentational component is a drop-in replacement for it.
 */
export type ComponentProps<TElementType extends React.ElementType> =
  ModuleProps<TElementType> & React.ComponentPropsWithoutRef<TElementType>;

/** What a module's shell exposes to the components inside it. */
export interface ModuleContextValue {
  /** Reloads the route, as the shell's own retry does. */
  reloadModule: () => void;
}
