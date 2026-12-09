import type { ErrorComponentProps } from "@tanstack/react-router";
import { useRouter } from "@tanstack/react-router";
import { useMemo } from "react";
import { AppError } from "../error/error";
import { AppErrorComponent } from "./app-error-component";

/**
 * The router's `defaultErrorComponent`, for errors caught above any module.
 * TanStack's `reset` only clears the boundary, so the loaders are re-run first
 * or the same failed match throws straight back.
 */
export function ErrorComponent({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const appError = useMemo(
    () => AppError.fromInternal(error, AppError.Type.UNKNOWN),
    [error],
  );

  async function retry() {
    await router.invalidate();
    reset();
  }

  return <AppErrorComponent error={appError} onRetry={() => void retry()} />;
}
