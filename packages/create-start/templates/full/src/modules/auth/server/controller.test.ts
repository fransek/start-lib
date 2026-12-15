import { describe, expect, it, vi } from "vitest";
import { authController } from "./controller";

vi.mock("@fransek/start/auth/server", () => ({
  authFeatures: { passwordReset: true, emailVerification: false },
}));

describe("authController", () => {
  it("answers with the features the deployment offers", async () => {
    const response = await authController.request("/");

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      passwordReset: true,
      emailVerification: false,
    });
  });
});
