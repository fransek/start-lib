// @vitest-environment happy-dom
import type * as ReactRouter from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AppError } from "../error/error";
import { DEFAULT_LOCALE } from "../i18n/config";
import { ErrorBoundary } from "./error-boundary";

// The default fallback is localized, and `useLocale` reads the route params.
vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof ReactRouter>()),
  useParams: () => ({ locale: DEFAULT_LOCALE }),
}));

afterEach(cleanup);

/** Throws whatever it is given, on every render until `stop` says otherwise. */
function Throw({ error, stop }: { error: unknown; stop?: () => boolean }) {
  if (!stop?.()) {
    throw error;
  }

  return <div>recovered</div>;
}

/** A fallback with a retry button, so a test can press it by name. */
function retryFallback({ reset }: ErrorComponentProps<AppError>) {
  return <button onClick={reset}>retry</button>;
}

describe("ErrorBoundary", () => {
  it("normalizes what it caught before the fallback sees it", () => {
    render(
      <ErrorBoundary
        fallback={({ error }) => (
          <p>{`${error.name}/${error.type}/${error.id}`}</p>
        )}
      >
        <Throw error={new Error("kaput")} />
      </ErrorBoundary>,
    );

    const [name, type, id] = screen
      .getByText(/^AppError/)
      .textContent.split("/");
    expect(name).toBe("AppError");
    expect(type).toBe(AppError.Type.UNKNOWN);
    expect(id).toBeTruthy();
  });

  it("redoes the failed work before rendering the children again", () => {
    let failing = true;
    const reload = vi.fn(() => {
      failing = false;
    });

    render(
      <ErrorBoundary reload={reload} fallback={retryFallback}>
        <Throw error={new Error("kaput")} stop={() => !failing} />
      </ErrorBoundary>,
    );

    fireEvent.click(screen.getByText("retry"));

    expect(reload).toHaveBeenCalledTimes(1);
    expect(screen.getByText("recovered")).toBeTruthy();
  });

  it("recovers on a resetKeys change without redoing the work", () => {
    let failing = true;
    const reload = vi.fn();
    const stop = () => !failing;

    const { rerender } = render(
      <ErrorBoundary
        reload={reload}
        resetKeys={["/one"]}
        fallback={retryFallback}
      >
        <Throw error={new Error("kaput")} stop={stop} />
      </ErrorBoundary>,
    );
    expect(screen.getByText("retry")).toBeTruthy();

    // New keys mean the inputs have already been replaced.
    failing = false;
    rerender(
      <ErrorBoundary
        reload={reload}
        resetKeys={["/two"]}
        fallback={retryFallback}
      >
        <Throw error={new Error("kaput")} stop={stop} />
      </ErrorBoundary>,
    );

    expect(screen.getByText("recovered")).toBeTruthy();
    expect(reload).not.toHaveBeenCalled();
  });
});
