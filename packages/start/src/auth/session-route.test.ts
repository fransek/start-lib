import { describe, expect, it, vi } from "vitest";
import { navigationSession } from "./loader";
import type { RootBeforeLoadOptions } from "./session-route";
import { sessionFromContext, sessionRoute } from "./session-route";

vi.mock("./loader", () => ({ navigationSession: vi.fn() }));

const user = { id: "u1", name: "Ada", email: "ada@example.com" };
const options = {
  context: { origin: "https://example.com" },
} as RootBeforeLoadOptions<{ origin: string }>;

describe("sessionRoute", () => {
  it("puts the session in context", async () => {
    vi.mocked(navigationSession).mockResolvedValue(user);

    expect(await sessionRoute().beforeLoad(options)).toEqual({ session: user });
  });

  it("runs the app's beforeLoad with the session and merges its context", async () => {
    vi.mocked(navigationSession).mockResolvedValue(user);
    const own = vi.fn(({ context }) => ({
      greeting: `Hi ${context.session?.name}`,
    }));

    const context = await sessionRoute(own).beforeLoad(options);

    expect(own).toHaveBeenCalledWith(
      expect.objectContaining({
        context: { origin: "https://example.com", session: user },
      }),
    );
    expect(context).toEqual({ greeting: "Hi Ada", session: user });
  });

  it("keeps its session over one the app's beforeLoad returns", async () => {
    vi.mocked(navigationSession).mockResolvedValue(null);

    const context = await sessionRoute(() => ({ session: user })).beforeLoad(
      options,
    );

    expect(context.session).toBeNull();
  });

  it("lets a redirect from the app's beforeLoad through", async () => {
    vi.mocked(navigationSession).mockResolvedValue(null);
    const redirect = new Error("redirect");

    await expect(
      sessionRoute(() => {
        throw redirect;
      }).beforeLoad(options),
    ).rejects.toBe(redirect);
  });
});

describe("sessionFromContext", () => {
  it("reads a signed-out session as null", () => {
    expect(sessionFromContext({ session: null })).toBeNull();
  });

  it("names the fix when the root route has no sessionRoute", () => {
    expect(() => sessionFromContext({ origin: "x" })).toThrow(
      /spread `sessionRoute\(\)` into the root route/,
    );
  });
});
