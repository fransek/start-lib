import type { ErrorComponentProps } from "@tanstack/react-router";
import React from "react";
import { AppError } from "../error/error";
import { AppErrorComponent } from "./app-error-component";

export interface ErrorBoundaryProps {
  fallback?:
    | React.ReactNode
    | ((props: ErrorComponentProps<AppError>) => React.ReactNode);
  /**
   * A change here (shallow, positional) clears the caught error. Without it a
   * boundary holds its error until unmount, keeping the fallback on screen
   * across client-side navigations.
   */
  resetKeys?: readonly unknown[];
  /**
   * Redoes the work the subtree renders from. When the failure is part of the
   * data the children were handed, clearing the error is not enough — the same
   * data just throws again. Only the fallback's retry calls this; a `resetKeys`
   * change does not, since new keys mean the inputs were already replaced.
   */
  reload?: () => void;
  children: React.ReactNode;
}

/**
 * Catches render errors below it and shows a fallback instead of losing the page.
 * Anything thrown is normalized to an `AppError`, so it is reported once under a
 * stable id the user can quote.
 */
export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  { caught: boolean; error: AppError | null }
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { caught: false, error: null };
  }

  static getDerivedStateFromError(error: unknown) {
    // Kept pure: an `AppError` is already normalized and reported, so it is
    // adopted as-is. Anything else is wrapped in `componentDidCatch`, because
    // constructing an `AppError` reports it and React may call a render-phase
    // method twice — as StrictMode does, which would double-report.
    return {
      caught: true,
      error: error instanceof AppError ? error : null,
    };
  }

  componentDidCatch(error: unknown) {
    // Already normalized by `getDerivedStateFromError`; nothing to report.
    if (this.state.error) return;

    this.setState({
      error: AppError.fromInternal(error, AppError.Type.UNKNOWN, {
        description: "Unknown",
        severity: AppError.Severity.CRITICAL,
      }),
    });
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (!this.state.caught) return;

    const prev = prevProps.resetKeys;
    const next = this.props.resetKeys;
    if (!prev || !next) return;

    const changed =
      prev.length !== next.length ||
      next.some((key, index) => !Object.is(key, prev[index]));

    if (changed) {
      this.reset();
    }
  }

  /** The recovery for inputs that have already changed. */
  reset = () => {
    this.setState({ caught: false, error: null });
  };

  /**
   * What the fallback is handed as `reset`. Both updates batch into one render,
   * so the children come back with the new data rather than rendering once
   * against the data that failed.
   */
  retry = () => {
    this.props.reload?.();
    this.reset();
  };

  render() {
    const { caught, error } = this.state;

    if (caught) {
      // `componentDidCatch` normalizes during the same commit, and the
      // re-render is flushed before paint — so this renders nothing for a
      // frame rather than a fallback without an id.
      if (error === null) return null;

      const { fallback } = this.props;

      if (typeof fallback === "function") {
        return fallback({ error, reset: this.retry });
      }

      return (
        fallback ?? <AppErrorComponent error={error} onRetry={this.retry} />
      );
    }

    return this.props.children;
  }
}
