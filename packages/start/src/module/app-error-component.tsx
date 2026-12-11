import type { ComponentType } from "react";
import swapped from "virtual:@fransek/start/components/AppErrorComponent";
import type { AppError } from "../error/error";

export interface AppErrorComponentProps {
  error: AppError;
  onRetry: () => void;
}

const SwappedAppErrorComponent =
  swapped as ComponentType<AppErrorComponentProps>;

/**
 * The fallback the error boundary, the module shell and the router's error
 * component share. The package's card (`DefaultAppErrorComponent`) unless the
 * application swaps it through the Vite plugin's
 * `components.AppErrorComponent`.
 */
export function AppErrorComponent(props: AppErrorComponentProps) {
  return <SwappedAppErrorComponent {...props} />;
}
