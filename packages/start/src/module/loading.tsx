import type { ComponentType } from "react";
import swapped from "virtual:@fransek/start/components/Loading";

export interface LoadingProps {
  className?: string;
  "data-testid"?: string;
}

const SwappedLoading = swapped as ComponentType<LoadingProps>;

/**
 * The suspense fallback for modules, `Suspense` and the router's pending
 * component. The package's spinner (`DefaultLoading`) unless the application
 * swaps it through the Vite plugin's `components.Loading`.
 */
export default function Loading(props: LoadingProps) {
  return <SwappedLoading {...props} />;
}
