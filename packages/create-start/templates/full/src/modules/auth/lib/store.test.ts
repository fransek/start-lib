import { createFieldState } from "@fransek/form";
import { processAuthRequest } from "@fransek/start/auth";
import { AppError } from "@fransek/start/error";
import { toast } from "@fransek/start/toast";
import { Result } from "evercatch";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { authClient } from "../../../auth/client";
import { authStore, setEmail, setName, setPassword, submit } from "./store";

// The layer below the store: Better Auth's client, through the package's
// error handling.
vi.mock("../../../auth/client", () => ({
  authClient: {
    signIn: { email: vi.fn() },
    signUp: { email: vi.fn() },
    requestPasswordReset: vi.fn(),
  },
}));
vi.mock("@fransek/start/auth", () => ({
  processAuthRequest: vi.fn(),
}));
vi.mock("@fransek/start/toast", () => ({ toast: { error: vi.fn() } }));

const links = {
  resetPassword: "/en/reset-password",
  verifyEmail: "/en/verify-email",
};
const failure = new AppError("Refused", AppError.Type.AUTH);
const signedIn = Result.ok({ token: "token" });

function fill(name: string, email: string, password: string) {
  setName(createFieldState(name));
  setEmail(createFieldState(email));
  setPassword(createFieldState(password));
}

beforeEach(() => {
  vi.clearAllMocks();
  fill(" Ada ", " ada@example.com ", "correct horse");
});

// Global, so what one test typed would reach the next.
afterEach(() => authStore.reset());

describe("submit", () => {
  it("signs in with the trimmed email and resolves true", async () => {
    vi.mocked(processAuthRequest).mockResolvedValue(signedIn);

    expect(await submit("sign-in", links)).toBe(true);
    expect(authClient.signIn.email).toHaveBeenCalledWith({
      email: "ada@example.com",
      password: "correct horse",
      callbackURL: "/en/verify-email",
      fetchOptions: expect.anything(),
    });
    expect(authStore.get().password.value).toBe("");
  });

  it("keeps Better Auth from following a sign-in to the verification page", async () => {
    vi.mocked(processAuthRequest).mockResolvedValue(signedIn);

    await submit("sign-in", links);
    const [{ fetchOptions }] = vi.mocked(authClient.signIn.email).mock.calls[0];
    const onSuccess = fetchOptions?.onSuccess as
      ((context: { data: { redirect: boolean } }) => void) | undefined;
    const context = { data: { redirect: true } };
    onSuccess?.(context);
    expect(context.data.redirect).toBe(false);
  });

  it("signs up with the trimmed name", async () => {
    vi.mocked(processAuthRequest).mockResolvedValue(signedIn);

    expect(await submit("sign-up", links)).toBe(true);
    expect(authClient.signUp.email).toHaveBeenCalledWith({
      email: "ada@example.com",
      password: "correct horse",
      name: "Ada",
      callbackURL: "/en/verify-email",
    });
  });

  it("toasts a failure and keeps what was typed", async () => {
    vi.mocked(processAuthRequest).mockResolvedValue(Result.err(failure));

    expect(await submit("sign-in", links)).toBe(false);
    expect(toast.error).toHaveBeenCalledWith(failure);
    expect(authStore.get().password.value).toBe("correct horse");
  });

  it("asks to check email when sign-up signs no one in", async () => {
    vi.mocked(processAuthRequest).mockResolvedValue(Result.ok({ token: null }));

    expect(await submit("sign-up", links)).toBe(false);
    expect(authStore.get()).toMatchObject({
      email: { value: " ada@example.com " },
      password: { value: "" },
      notice: { mode: "sign-up" },
    });
  });

  it("requests a reset link to the given page and keeps the email", async () => {
    vi.mocked(processAuthRequest).mockResolvedValue(Result.ok({}));

    expect(await submit("forgot-password", links)).toBe(false);
    expect(authClient.requestPasswordReset).toHaveBeenCalledWith({
      email: "ada@example.com",
      redirectTo: "/en/reset-password",
    });
    expect(authStore.get()).toMatchObject({
      email: { value: " ada@example.com " },
      notice: { mode: "forgot-password" },
    });
  });
});
