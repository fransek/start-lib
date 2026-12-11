import { components } from "../app/components";
import type { AppError } from "../error/error";
import { DefaultErrorReference } from "./default-error-reference";

export interface ErrorReferenceProps {
  error: AppError;
}

/**
 * The id a user can quote back to find this failure in the logs. Shared by
 * every surface that shows an `AppError` (the error card, `toast.error`), so a
 * report reads the same wherever it was taken from. The package's
 * (`DefaultErrorReference`) unless the application replaces it in `src/start.components.tsx`.
 */
export function ErrorReference(props: ErrorReferenceProps) {
  // Read at render rather than at import, so the application's file may
  // import from a barrel that leads back here.
  const Component = components.ErrorReference ?? DefaultErrorReference;
  return <Component {...props} />;
}
