import { Result } from "evercatch";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { auth } from "../../test/auth";
import { getRequestContext } from "../request/context";
import { fakeRequestContext } from "../request/testing";
import { getUser, requireUser, userFromRequest } from "./session";

vi.mock("../request/context", () => ({ getRequestContext: vi.fn() }));

const user = { id: "user-1", name: "Ada", email: "ada@example.com" };

function signedIn(as: typeof user | null) {
  vi.mocked(getRequestContext).mockReturnValue(
    fakeRequestContext({ user: () => Promise.resolve(Result.ok(as)) }),
  );
}

beforeEach(() => {
  vi.mocked(getRequestContext).mockReturnValue(undefined);
});

it("reads the session through the application's server instance", async () => {
  const request = new Request("https://example.com");
  auth.api.getSession.mockResolvedValueOnce({ user });
  expect(await userFromRequest(request)).toEqual([null, user]);
  expect(auth.api.getSession).toHaveBeenCalledWith({
    headers: request.headers,
  });
});

describe("getUser", () => {
  it("answers with the request context's user", async () => {
    signedIn(user);

    expect(await getUser()).toEqual([null, user]);
  });

  // Nothing in the app asks off-request; a script that does should hear why
  // rather than be told it is signed out.
  it("fails as TECHNICAL outside a request", async () => {
    const [error] = await getUser();

    expect(error?.type).toBe("TECHNICAL");
  });
});

describe("requireUser", () => {
  it("fails as AUTH for a signed-out visitor", async () => {
    signedIn(null);

    const [error] = await requireUser();

    expect(error?.type).toBe("AUTH");
  });
});
