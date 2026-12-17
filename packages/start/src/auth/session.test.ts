import { Result } from "evercatch";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getRequestContext } from "../request/context";
import { fakeRequestContext } from "../request/testing";
import { getUser, requireUser } from "./session";

vi.mock("../request/context", () => ({ getRequestContext: vi.fn() }));

const user = { id: "user-1", name: "Ada", email: "ada@example.com" };

function signedIn(as: typeof user | null) {
  vi.mocked(getRequestContext).mockReturnValue(
    fakeRequestContext({
      session: () =>
        Promise.resolve(
          Result.ok(
            as && ({ user: as, session: { id: "session-1" } } as never),
          ),
        ),
    }),
  );
}

beforeEach(() => {
  vi.mocked(getRequestContext).mockReturnValue(undefined);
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
