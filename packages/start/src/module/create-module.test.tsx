// @vitest-environment happy-dom
import type * as ReactRouter from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from "@tanstack/react-router";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { Result } from "evercatch";
import { use } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LoaderResult } from "../api/loader-data";
import { invalidateTags } from "../cache/cache";
import { AppError } from "../error/error";
import { DEFAULT_LOCALE } from "../i18n/config";
import { createModule } from "./create-module";
import type { ModuleProps } from "./types";

// The shell's own UI is localized, and `useLocale` reads the route params.
vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof ReactRouter>()),
  useParams: () => ({ locale: DEFAULT_LOCALE }),
}));

afterEach(cleanup);

interface ProbeProps extends ModuleProps<"div"> {
  data: Promise<LoaderResult<string>>;
}

type Loaded = Result<string, AppError>;

const ok = (value: string): Loaded => Result.ok(value);

/** Stands in for a module's component, throwing the way `useDataOrThrow` does. */
function Probe({ data }: ProbeProps) {
  const value = Result.unwrapOr(use(data), "");

  if (value.startsWith("fail")) {
    throw new AppError(value, AppError.Type.SERVICE);
  }

  return <div>{value}</div>;
}

/** A fallback with a retry button, so a test can press it by name. */
function errorFallback({ reset }: ErrorComponentProps<AppError>) {
  return <button onClick={reset}>retry</button>;
}

/** A promise the test settles when it chooses, to hold a load in flight. */
function gate<T>() {
  let open!: (value: T) => void;
  const promise = new Promise<T>((resolve) => (open = resolve));
  return { promise, open };
}

/**
 * Renders `Page` as the component of `/`, with `load` as its loader, beside an
 * empty `/other` to navigate away to. The shell's retry goes through the
 * router, so it can only be tested inside one.
 */
async function renderRoute<T>(
  load: () => Promise<T> | T,
  Page: (props: { data: T }) => React.ReactElement,
  options: { staleReloadMode?: "background" | "blocking" } = {},
) {
  const rootRoute = createRootRoute({ component: Outlet });
  const page = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    loader: { handler: load, ...options },
    component: function PageRoute() {
      return <Page data={page.useLoaderData() as T} />;
    },
  });
  const other = createRoute({
    getParentRoute: () => rootRoute,
    path: "/other",
    component: () => <p>elsewhere</p>,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([page, other]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });

  await act(async () => {
    render(<RouterProvider router={router} />);
  });

  /** Typed loosely: the registered route types are the app's, not these. */
  const navigate = (to: "/" | "/other") =>
    act(async () => {
      await router.navigate({ to } as Parameters<typeof router.navigate>[0]);
    });

  return { navigate };
}

const fallback = <p>loading</p>;

describe("createModule", () => {
  it("renders the component against the data it was handed", async () => {
    const Module = createModule(Probe, { loader: async () => ok("loaded") });

    await renderRoute(
      () => ({ probe: Promise.resolve(Result.ok("from the route")) }),
      ({ data }) => <Module data={data.probe} />,
    );

    expect(screen.getByText("from the route")).toBeTruthy();
  });

  it("retries by running the route's loader again", async () => {
    const loader = vi
      .fn<() => Promise<Loaded>>()
      .mockResolvedValueOnce(ok("fail once"))
      .mockResolvedValue(ok("second try"));
    const Module = createModule(Probe, { loader });

    await renderRoute(
      () => ({ probe: Module.loader() }),
      ({ data }) => <Module data={data.probe} errorFallback={errorFallback} />,
    );

    await act(async () => {
      fireEvent.click(screen.getByText("retry"));
    });

    expect(loader).toHaveBeenCalledTimes(2);
    expect(screen.getByText("second try")).toBeTruthy();
  });

  it("keeps a successful retry when the page is returned to", async () => {
    const loader = vi
      .fn<() => Promise<Loaded>>()
      .mockResolvedValueOnce(ok("fail once"))
      .mockResolvedValueOnce(ok("recovered"))
      // Held, so what is on screen after returning is the router's cached
      // match rather than the reload it starts.
      .mockReturnValue(gate<Loaded>().promise);
    const Module = createModule(Probe, { loader });

    const { navigate } = await renderRoute(
      () => ({ probe: Module.loader() }),
      ({ data }) => <Module data={data.probe} errorFallback={errorFallback} />,
    );
    await act(async () => {
      fireEvent.click(screen.getByText("retry"));
    });

    await navigate("/other");
    await navigate("/");

    expect(loader).toHaveBeenCalledTimes(3);
    expect(screen.getByText("recovered")).toBeTruthy();
  });

  type Load = () => Promise<LoaderResult<string>>;
  const passThrough = (loader: Load) => ({ probe: loader() });
  const awaitFirst = async (loader: Load) => ({
    probe: Promise.resolve(await loader()),
  });

  // A page may pass its loader through and reload in the background, or await
  // and block, keeping the old match on screen until the loader resolves. A page that awaits but does not block has `invalidate`
  // resolve before its new data is published.
  it.each([
    {
      shape: "a background route",
      staleReloadMode: "background",
      load: passThrough,
    },
    {
      shape: "a blocking route that awaits",
      staleReloadMode: "blocking",
      load: awaitFirst,
    },
    {
      shape: "a background route that awaits",
      staleReloadMode: "background",
      load: awaitFirst,
    },
  ] as const)(
    "shows its pending state until $shape has reloaded",
    async ({ staleReloadMode, load }) => {
      const second = gate<Loaded>();
      const loader = vi
        .fn<() => Promise<Loaded>>()
        .mockResolvedValueOnce(ok("fail once"))
        .mockReturnValue(second.promise);
      const Module = createModule(Probe, { loader });
      // Counted, because a card shown again for a moment between the click
      // and the new data is gone again by the time `act` returns.
      const cardRendered = vi.fn(errorFallback);

      await renderRoute(
        () => load(Module.loader),
        ({ data }) => (
          <Module
            data={data.probe}
            fallback={fallback}
            errorFallback={cardRendered}
          />
        ),
        { staleReloadMode },
      );
      cardRendered.mockClear();

      await act(async () => {
        fireEvent.click(screen.getByText("retry"));
      });

      expect(screen.getByText("loading")).toBeTruthy();

      await act(async () => {
        second.open(ok("second try"));
      });

      expect(screen.getByText("second try")).toBeTruthy();
      expect(cardRendered).not.toHaveBeenCalled();
    },
  );

  it("comes back to the card when the retry brings the same data", async () => {
    // Cached, and not a failed `Result`, so the reload hands back the very
    // promise that failed to render.
    const loader = vi.fn(async () => ok("fail to render"));
    const Module = createModule(Probe, {
      loader,
      cache: { maxAge: 60_000 },
    });

    await renderRoute(
      () => ({ probe: Module.loader() }),
      ({ data }) => (
        <Module
          data={data.probe}
          fallback={fallback}
          errorFallback={errorFallback}
        />
      ),
    );

    await act(async () => {
      fireEvent.click(screen.getByText("retry"));
    });

    expect(loader).toHaveBeenCalledTimes(1);
    // Not at once: the shell gives a background reload a task to publish.
    expect(await screen.findByText("retry")).toBeTruthy();
  });

  it("keeps showing what it has while the route reloads in the background", async () => {
    const second = gate<Loaded>();
    const loader = vi
      .fn<() => Promise<Loaded>>()
      .mockResolvedValueOnce(ok("first"))
      .mockReturnValue(second.promise);
    const Module = createModule(Probe, { loader });

    const { navigate } = await renderRoute(
      () => ({ probe: Module.loader() }),
      ({ data }) => <Module data={data.probe} fallback={fallback} />,
    );
    await navigate("/other");

    await navigate("/");

    expect(loader).toHaveBeenCalledTimes(2);
    expect(screen.getByText("first")).toBeTruthy();
    expect(screen.queryByText("loading")).toBeNull();

    await act(async () => {
      second.open(ok("second"));
    });

    expect(screen.getByText("second")).toBeTruthy();
  });

  it("takes the fallbacks given to one instance over the module's own", async () => {
    const Module = createModule(Probe, {
      loader: async () => ok("x"),
      errorFallback: <p>module default</p>,
    });

    await renderRoute(
      () => ({ probe: Promise.resolve(Result.ok("fail")) }),
      ({ data }) => (
        <Module data={data.probe} errorFallback={<p>this instance</p>} />
      ),
    );

    expect(screen.getByText("this instance")).toBeTruthy();
    expect(screen.queryByText("module default")).toBeNull();
  });

  it("keeps the shell's own props off the component below it", async () => {
    const seen: Array<string> = [];

    function Spy(props: ProbeProps) {
      seen.push(...Object.keys(props));
      return <div>ok</div>;
    }

    const Module = createModule(Spy, { loader: async () => ok("x") });

    await renderRoute(
      () => ({ probe: Promise.resolve(Result.ok("value")) }),
      ({ data }) => (
        <Module
          data={data.probe}
          data-testid="spy"
          fallback={null}
          errorFallback={null}
        />
      ),
    );

    expect(seen).toContain("data");
    expect(seen).toContain("data-testid");
    expect(seen).not.toContain("fallback");
    expect(seen).not.toContain("errorFallback");
  });
});

interface ResultProbeProps extends ModuleProps<"div"> {
  data: LoaderResult<string> | Promise<LoaderResult<string>>;
}

/** Never rendered: the cache is on `Module.loader`, not in the render. */
const ResultProbe = (_: ResultProbeProps) => <div />;

describe("createModule with a cache", () => {
  it("hands back the promise it already has for the same arguments", () => {
    const loader = vi.fn(async (id: string) => ok(id));
    const Module = createModule(ResultProbe, {
      loader,
      cache: { maxAge: 60_000 },
    });

    expect(Module.loader("a")).toBe(Module.loader("a"));
    expect(Module.loader("a")).not.toBe(Module.loader("b"));
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it("loads again after a failure rather than keeping it", async () => {
    const loader = vi
      .fn<() => Promise<Loaded>>()
      .mockResolvedValueOnce(
        Result.err(new AppError("down", AppError.Type.NETWORK)),
      )
      .mockResolvedValue(ok("up"));
    const Module = createModule(ResultProbe, {
      loader,
      cache: { maxAge: 60_000 },
    });

    await Module.loader();

    await expect(Module.loader()).resolves.toEqual(Result.ok("up"));
  });

  it("loads again once a tag it shares is invalidated", () => {
    const loader = vi.fn(async () => ok("value"));
    const Module = createModule(ResultProbe, {
      loader,
      cache: { maxAge: 60_000, tags: ["posts"] },
    });
    const first = Module.loader();

    invalidateTags("follows");
    expect(Module.loader()).toBe(first);

    invalidateTags("posts");
    expect(Module.loader()).not.toBe(first);
  });
});
