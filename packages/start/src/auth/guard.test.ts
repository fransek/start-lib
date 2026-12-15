import { describe, expect, it, vi } from "vitest";
import { redirectSignedIn, requireSignedIn } from "./guard";

const user = { id: "u1", name: "Ada", email: "ada@example.com" };
const location = { href: "/en/account?tab=2" };

describe("requireSignedIn", () => {
  it("returns the signed-in user", () => {
    const signIn = vi.fn();

    expect(
      requireSignedIn({ context: { session: user }, location }, { signIn }),
    ).toEqual({ session: user });
    expect(signIn).not.toHaveBeenCalled();
  });

  it("throws what signIn builds from the page asked for", () => {
    const redirect = { to: "/sign-in" };

    expect(() =>
      requireSignedIn(
        { context: { session: null }, location },
        { signIn: (returnTo) => ({ ...redirect, returnTo }) },
      ),
    ).toThrow(expect.objectContaining({ returnTo: "/en/account?tab=2" }));
  });

  it("fails loudly when the root route is not the package's", () => {
    expect(() =>
      requireSignedIn({ context: {}, location }, { signIn: vi.fn() }),
    ).toThrow(/createRootRoute/);
  });
});

describe("redirectSignedIn", () => {
  it("lets a signed-out visitor through", () => {
    const home = vi.fn();

    expect(
      redirectSignedIn({ context: { session: null } }, { home }),
    ).toBeUndefined();
    expect(home).not.toHaveBeenCalled();
  });

  it("throws what home builds for a signed-in visitor", () => {
    expect(() =>
      redirectSignedIn(
        { context: { session: user } },
        { home: (session) => ({ to: "/", name: session.name }) },
      ),
    ).toThrow(expect.objectContaining({ name: "Ada" }));
  });

  it("fails loudly when the root route is not the package's", () => {
    expect(() => redirectSignedIn({ context: {} }, { home: vi.fn() })).toThrow(
      /createRootRoute/,
    );
  });
});
