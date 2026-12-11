import { components } from "../app/components";
import type { AppError } from "../error/error";
import { DefaultAppErrorComponent } from "./default-app-error-component";

export interface AppErrorComponentProps {
  error: AppError;
  onRetry: () => void;
}

/**
 * The fallback the error boundary, the module shell and the router's error
 * component share. The package's card (`DefaultAppErrorComponent`) unless the
 * application replaces it in `src/start.components.tsx`.
 */
export function AppErrorComponent(props: AppErrorComponentProps) {
  // Read at render rather than at import, so the application's file may
  // import from a barrel that leads back here.
  const Component = components.AppErrorComponent ?? DefaultAppErrorComponent;
  return <Component {...props} />;
}
