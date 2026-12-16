import { createFieldState } from "@fransek/form";
import { processAuthRequest } from "@fransek/start/auth";
import { AppError } from "@fransek/start/error";
import { toast } from "@fransek/start/toast";
import { Result } from "evercatch";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { authClient } from "../../../auth/client";
import { resetPasswordStore, setPassword, submit } from "./store";

vi.mock("../../../auth/client", () => ({
  authClient: { resetPassword: vi.fn() },
}));
vi.mock("@fransek/start/auth", () => ({
  processAuthRequest: vi.fn(),
}));
vi.mock("@fransek/start/toast", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

beforeEach(() => {
  vi.clearAllMocks();
  setPassword(createFieldState("correct horse"));
});

afterEach(() => resetPasswordStore.reset());

describe("submit", () => {
  it("sends the token and new password, and resolves true", async () => {
    vi.mocked(processAuthRequest).mockResolvedValue(
      Result.ok({ status: true }),
    );

    expect(await submit("token")).toBe(true);
    expect(authClient.resetPassword).toHaveBeenCalledWith({
      token: "token",
      newPassword: "correct horse",
    });
    expect(toast.success).toHaveBeenCalled();
  });

  it("toasts a failure", async () => {
    const failure = new AppError("Expired", AppError.Type.AUTH);
    vi.mocked(processAuthRequest).mockResolvedValue(Result.err(failure));

    expect(await submit("token")).toBe(false);
    expect(toast.error).toHaveBeenCalledWith(failure);
  });
});
