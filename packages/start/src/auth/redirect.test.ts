import { beforeEach, describe, expect, it, vi } from "vitest";
import { getSession } from "./loader";
import { requireSession, returnPath } from "./redirect";

vi.mock("./loader", () => ({ getSession: vi.fn() }));

const user = { id: "u1", name: "Ada", email: "ada@example.com" };

beforeEach(() => {
  vi.clearAllMocks();
});

describe("returnPath", () => {
  it("keeps a path on this site with its search and hash", () => {
    expect(returnPath("/en/account?tab=2#email")).toBe(
      "/en/account?tab=2#email",
    );
  });

  it.each([
    ["an absolute URL", "https://evil.example/en"],
    ["a protocol-relative URL", "//evil.example/en"],
    ["a backslash the browser reads as a slash", "/\\evil.example"],
    ["a tab the browser strips", "/\t/evil.example"],
    ["a newline the browser strips", "/\n/evil.example"],
    ["a javascript: URL", "javascript:alert(1)"],
    ["a path without a leading slash", "en/account"],
    ["an empty string", ""],
    ["something other than a string", ["/en/account"]],
    ["nothing", undefined],
  ])("drops %s", (_, value) => {
    expect(returnPath(value)).toBeUndefined();
  });

  it("drops a path back to the current page", () => {
    expect(returnPath("/en/sign-in?mode=sign-up", "/en/sign-in")).toBe(
      undefined,
    );
    expect(returnPath("/en/account", "/en/sign-in")).toBe("/en/account");
  });

  it("resolves dot segments before comparing", () => {
    expect(returnPath("/en/x/../sign-in", "/en/sign-in")).toBeUndefined();
  });
});

describe("requireSession", () => {
  it("answers the signed-in user", async () => {
    vi.mocked(getSession).mockResolvedValue(user);
    const signIn = vi.fn();

    await expect(
      requireSession({ href: "/en/account" }, signIn),
    ).resolves.toEqual(user);
    expect(signIn).not.toHaveBeenCalled();
  });

  it("throws the sign-in redirect, built from the page asked for", async () => {
    vi.mocked(getSession).mockResolvedValue(null);
    const redirect = { to: "/en/sign-in" };
    const signIn = vi.fn(() => redirect);

    await expect(
      requireSession({ href: "/en/account?tab=2" }, signIn),
    ).rejects.toBe(redirect);
    expect(signIn).toHaveBeenCalledWith("/en/account?tab=2");
  });
});
