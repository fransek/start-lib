import type { Inferable } from "evercatch";
import type React from "react";
import type { LoaderData } from "../api/loader-data";

/**
 * The props every module and component accepts. Given the module's loader as
 * `TLoader` (`typeof client.getTodos`), it adds the `data` prop that
 * `createModule` hands the loader's result through, typed as `LoaderData`.
 */
export type ModuleProps<
  TElementType extends React.ElementType,
  TLoader extends Inferable | undefined = undefined,
> = {
  className?: string;
  "data-testid"?: string;
  "data-analyticsid"?: string;
  ref?: React.Ref<React.ComponentRef<TElementType>>;
  // Wrapped in a tuple so a union of loaders is one `data` prop, not a union
  // of props objects.
} & ([TLoader] extends [Inferable] ? { data: LoaderData<TLoader> } : unknown);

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
