import { createRoute, createRouter } from "@tanstack/react-router";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { navigationSession } from "./loader";
import {
  createRootRoute,
  createRootRouteWithContext,
  sessionFromContext,
} from "./root-route";
import type { SerializedSessionUser } from "./session";

vi.mock("./loader", () => ({ navigationSession: vi.fn() }));

const user = { id: "u1", name: "Ada", email: "ada@example.com" };
const args = { context: { origin: "https://example.com" } };

type BeforeLoad = (options: typeof args) => Promise<Record<string, unknown>>;
const beforeLoadOf = (route: { options: unknown }) =>
  (route.options as { beforeLoad: BeforeLoad }).beforeLoad;

describe("createRootRoute", () => {
  it("puts the session in context", async () => {
    vi.mocked(navigationSession).mockResolvedValue(user);

    expect(await beforeLoadOf(createRootRoute())(args)).toEqual({
      session: user,
    });
  });

  it("runs the app's beforeLoad with the session and merges its context", async () => {
    vi.mocked(navigationSession).mockResolvedValue(user);
    const own = vi.fn(({ context }: { context: { session: typeof user } }) => ({
      greeting: `Hi ${context.session.name}`,
    }));

    const context = await beforeLoadOf(
      createRootRoute({ beforeLoad: own as never }),
    )(args);

    expect(own).toHaveBeenCalledWith(
      expect.objectContaining({
        context: { origin: "https://example.com", session: user },
      }),
    );
    expect(context).toEqual({ greeting: "Hi Ada", session: user });
  });

  it("keeps its session over one the app's beforeLoad returns", async () => {
    vi.mocked(navigationSession).mockResolvedValue(null);

    const context = await beforeLoadOf(
      createRootRoute({ beforeLoad: (() => ({ session: user })) as never }),
    )(args);

    expect(context.session).toBeNull();
  });

  it("lets a redirect from the app's beforeLoad through", async () => {
    vi.mocked(navigationSession).mockResolvedValue(null);
    const redirect = new Error("redirect");

    await expect(
      beforeLoadOf(
        createRootRoute({
          beforeLoad: (() => {
            throw redirect;
          }) as never,
        }),
      )(args),
    ).rejects.toBe(redirect);
  });
});

describe("sessionFromContext", () => {
  it("reads a signed-out session as null", () => {
    expect(sessionFromContext({ session: null })).toBeNull();
  });

  it("names the fix when the root route is the router's own", () => {
    expect(() => sessionFromContext({ origin: "x" })).toThrow(
      /`createRootRoute` from `@fransek\/start\/auth`/,
    );
  });
});

// Checked by `tsc`: these break when the router's own type parameters change
// under the ones `createRootRoute` mirrors.
describe("createRootRoute types", () => {
  it("gives the root's beforeLoad and every child the session", () => {
    const root = createRootRoute({
      beforeLoad: ({ context }) => {
        expectTypeOf(
          context.session,
        ).toEqualTypeOf<SerializedSessionUser | null>();
        return { origin: "https://example.com" };
      },
      context: ({ context }) => {
        // @ts-expect-error The router runs `context` before any `beforeLoad`.
        void context.session;
        return {};
      },
    });
    const child = createRoute({
      getParentRoute: () => root,
      path: "/",
      beforeLoad: ({ context }) => {
        expectTypeOf(
          context.session,
        ).toEqualTypeOf<SerializedSessionUser | null>();
        expectTypeOf(context.origin).toEqualTypeOf<string>();
      },
    });

    // The router is not asked to supply the session itself.
    createRouter({ routeTree: root.addChildren([child]) });
  });

  it("keeps a typed router context beside the session", () => {
    const root = createRootRouteWithContext<{ queryClient: number }>()({
      beforeLoad: ({ context }) => {
        expectTypeOf(context.queryClient).toEqualTypeOf<number>();
        expectTypeOf(
          context.session,
        ).toEqualTypeOf<SerializedSessionUser | null>();
      },
    });

    createRouter({ routeTree: root, context: { queryClient: 1 } });
    // @ts-expect-error The router context is still required.
    createRouter({ routeTree: root });
  });
});
