import { describe, expect, it, vi } from "vitest";
import { redirectSignedIn, requireSignedIn } from "./guard";

const user = { id: "u1", name: "Ada", email: "ada@example.com" };

describe("requireSignedIn", () => {
  it("narrows the signed-in session into the route context", () => {
    const signIn = vi.fn();
    const context = {
      context: { session: user },
      location: { href: "/en/account" },
    };

    expect(requireSignedIn(context, { signIn })).toEqual({ session: user });
    expect(signIn).not.toHaveBeenCalled();
  });

  it("throws the sign-in redirect for a signed-out visitor", () => {
    const redirect = { to: "/en/sign-in" };
    const signIn = vi.fn(() => redirect);
    const context = {
      context: { session: null },
      location: { href: "/en/account?tab=2" },
      params: { locale: "en" },
    };

    let thrown: unknown;
    try {
      requireSignedIn(context, { signIn });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBe(redirect);
    expect(signIn).toHaveBeenCalledWith("/en/account?tab=2", context);
  });

  it("can be configured as a beforeLoad handler", () => {
    const guard = requireSignedIn({
      signIn: () => {
        throw new Error("unreachable");
      },
    });

    expect(
      guard({
        context: { session: user },
        location: { href: "/en/account" },
      }),
    ).toEqual({ session: user });
  });
});

describe("redirectSignedIn", () => {
  it("lets a signed-out visitor through", () => {
    const home = vi.fn();
    const context = {
      context: { session: null },
      location: { href: "/en/sign-in" },
    };

    expect(redirectSignedIn(context, { home })).toBeUndefined();
    expect(home).not.toHaveBeenCalled();
  });

  it("throws the home redirect for a signed-in visitor", () => {
    const redirect = { to: "/en" };
    const home = vi.fn(() => redirect);
    const context = {
      context: { session: user },
      location: { href: "/en/sign-in" },
    };

    let thrown: unknown;
    try {
      redirectSignedIn(context, { home });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBe(redirect);
    expect(home).toHaveBeenCalledWith(context);
  });
});
