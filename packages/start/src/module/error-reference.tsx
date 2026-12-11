import type { ComponentType } from "react";
import swapped from "virtual:@fransek/start/components/ErrorReference";
import type { AppError } from "../error/error";

export interface ErrorReferenceProps {
  error: AppError;
}

const SwappedErrorReference = swapped as ComponentType<ErrorReferenceProps>;

/**
 * The id a user can quote back to find this failure in the logs. Shared by
 * every surface that shows an `AppError` (the error card, `toast.error`), so a
 * report reads the same wherever it was taken from. The package's
 * (`DefaultErrorReference`) unless the application swaps it through the Vite
 * plugin's `components.ErrorReference`.
 */
export function ErrorReference(props: ErrorReferenceProps) {
  return <SwappedErrorReference {...props} />;
}
