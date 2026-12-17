import { adminClient } from "better-auth/client/plugins";
import { admin } from "better-auth/plugins";
import { describe, expectTypeOf, it, vi } from "vitest";
import type { createAuth as CreateAuth } from "./create";
import { createAuthClient } from "./create-client";

vi.mock("better-auth/react", () => ({ createAuthClient: vi.fn(() => ({})) }));

// Types only: building a real instance needs a database. What these catch is
// a plugin's endpoints and fields getting lost between the application's
// options and the instance it registers.
declare const createAuth: typeof CreateAuth;

describe("createAuth", () => {
  it("carries a plugin's endpoints and user fields", () => {
    const build = () => createAuth({ plugins: [admin()] });
    type Auth = ReturnType<typeof build>;

    expectTypeOf<Auth["api"]>().toHaveProperty("banUser");
    expectTypeOf<Auth["$Infer"]["Session"]["user"]>().toHaveProperty("role");
  });

  it("keeps Better Auth's own endpoints without plugins", () => {
    const build = () => createAuth();
    type Auth = ReturnType<typeof build>;

    expectTypeOf<Auth["api"]>().toHaveProperty("getSession");
    expectTypeOf<Auth["api"]>().not.toHaveProperty("banUser");
  });
});

describe("createAuthClient", () => {
  it("carries a client plugin's actions", () => {
    const client = createAuthClient({ plugins: [adminClient()] });

    expectTypeOf(client).toHaveProperty("admin");
  });
});
