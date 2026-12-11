import { components } from "../app/components";
import { DefaultLoading } from "./default-loading";

export interface LoadingProps {
  className?: string;
  "data-testid"?: string;
}

/**
 * The suspense fallback for modules, `Suspense` and the router's pending
 * component. The package's spinner (`DefaultLoading`) unless the application replaces it in `src/start.components.tsx`.
 */
export default function Loading(props: LoadingProps) {
  // Read at render rather than at import, so the application's file may
  // import from a barrel that leads back here.
  const Component = components.Loading ?? DefaultLoading;
  return <Component {...props} />;
}
