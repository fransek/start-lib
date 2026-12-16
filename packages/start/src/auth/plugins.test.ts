import { describe, expect, expectTypeOf, it } from "vitest";
import { auth } from "./auth";
import { authClient } from "./client";

describe("application auth plugins", () => {
  it("adds the application's endpoints before the TanStack cookie bridge", () => {
    expect(auth.options.plugins.map((plugin) => plugin.id)).toEqual([
      "admin",
      "tanstack-start-cookies",
    ]);
    expect(auth.api.listUsers).toBeTypeOf("function");
    expectTypeOf(auth.api.listUsers).not.toBeAny();
    expectTypeOf<typeof auth.$Infer.Session.user>().toHaveProperty("role");
  });

  it("installs and types the browser plugin", () => {
    expect(
      authClient.admin.checkRolePermission({
        role: "admin",
        permissions: { user: ["list"] },
      }),
    ).toBe(true);
    expectTypeOf(authClient.admin.listUsers).toBeFunction();
    expectTypeOf(authClient.admin.listUsers).not.toBeAny();
  });
});
