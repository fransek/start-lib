import { Result } from "evercatch";
import type { ReactNode } from "react";
import { Suspense, createElement } from "react";
import { prerenderToNodeStream } from "react-dom/static";
import { describe, expect, it } from "vitest";
import { AppError } from "../error/error";
import type { ErrorResponse } from "../error/types";
import type { Awaitable } from "./loader-data";
import { toLoaderResult, useData, useDataOrThrow } from "./loader-data";

type LoaderResult = Result<string, ErrorResponse<"SERVICE">>;

const errorResponse: ErrorResponse<"SERVICE"> = {
  message: "The service is unavailable",
  type: AppError.Type.SERVICE,
  id: "error-id",
};

/**
 * Renders to HTML, waiting on everything it suspends on and collecting what it
 * threw. The hooks only mean anything inside a render, and SSR is the one
 * renderer this project already depends on.
 */
async function render(element: ReactNode) {
  const errors: Array<unknown> = [];
  const { prelude } = await prerenderToNodeStream(
    createElement(Suspense, { fallback: null }, element),
    { onError: (error) => void errors.push(error) },
  );

  let html = "";
  for await (const chunk of prelude) {
    html += String(chunk);
  }
  return { html, errors };
}

/** Renders `hook` for `data`, collecting what it returned and threw. */
async function renderHook<T>(
  hook: (data: Awaitable<LoaderResult>) => T,
  data: Awaitable<LoaderResult>,
) {
  const returned: Array<T> = [];
  const Component = () => {
    returned.push(hook(data));
    return null;
  };

  const { errors } = await render(createElement(Component));
  return { returned, errors };
}

describe("useData", () => {
  it("reads an already-settled result without suspending", async () => {
    const { returned } = await renderHook(useData, Result.ok("loaded"));

    expect(returned[0]).toEqual([null, "loaded"]);
  });

  it("suspends on a pending result", async () => {
    const { returned } = await renderHook(
      useData,
      Promise.resolve(Result.ok("streamed") as LoaderResult),
    );

    expect(returned[0]).toEqual([null, "streamed"]);
  });

  it("returns a failed result as an AppError instead of throwing", async () => {
    const { returned, errors } = await renderHook(
      useData,
      Result.err(errorResponse),
    );
    const [error] = returned[0];

    expect(errors).toEqual([]);
    expect(error).toBeInstanceOf(AppError);
    expect(error?.type).toBe(AppError.Type.SERVICE);
    // What the server reported is what the module gets to render.
    expect(error?.displayMessage).toBe("The service is unavailable");
    expect(error?.id).toBe("error-id");
    expect(error?.description).toBe("Unwrapping loader data");
  });
});

describe("useDataOrThrow", () => {
  it("returns the data of a successful result", async () => {
    const { returned } = await renderHook(useDataOrThrow, Result.ok("loaded"));

    expect(returned[0]).toBe("loaded");
  });

  it("throws an AppError for the boundary above on a failed result", async () => {
    const { errors } = await renderHook(
      useDataOrThrow,
      Result.err(errorResponse),
    );

    expect(errors[0]).toBeInstanceOf(AppError);
    expect((errors[0] as AppError).displayMessage).toBe(
      "The service is unavailable",
    );
  });
});

describe("toLoaderResult", () => {
  it("keeps a success as it is", () => {
    expect(toLoaderResult(Result.ok({ id: 1 }))).toEqual(Result.ok({ id: 1 }));
  });

  // Loader data crosses from the server to the browser, which would bring an
  // `AppError` back as a plain `Error`, without its type or id.
  it("turns a failure into the error's public response", () => {
    const error = new AppError("Lost", AppError.Type.DATABASE);

    const [response] = toLoaderResult(Result.err(error));

    expect(response).toEqual(error.response());
    expect(response).not.toBeInstanceOf(Error);
  });
});
