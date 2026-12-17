import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sendEmail = vi.fn(async () => [null, undefined]);
const allowOncePer = vi.fn(async () => true);
const betterAuth = vi.fn((options: unknown) => ({ options }));

/**
 * The Better Auth options the module builds, with `canSendEmail` set as a
 * deployment would have it. Imported per test, since the options are decided
 * once, when the module is first loaded.
 */
async function loadOptions(canSendEmail: boolean, own?: object) {
  vi.resetModules();

  vi.doMock("better-auth", () => ({ betterAuth }));
  vi.doMock("better-auth/adapters/drizzle", () => ({
    drizzleAdapter: vi.fn(),
  }));
  vi.doMock("better-auth/tanstack-start", () => ({
    tanstackStartCookies: () => "tanstackStartCookies",
  }));
  vi.doMock("@vercel/functions", () => ({ waitUntil: vi.fn() }));
  vi.doMock("../db/db", () => ({ db: {} }));
  vi.doMock("../email/send", () => ({
    sendEmail,
    canSendEmail,
    // Verification needs a real inbox, which the console transport is not.
    isEmailDelivered: canSendEmail,
  }));
  vi.doMock("./throttle", () => ({ allowOncePer }));

  const { createAuth } = await import("./create");
  createAuth(own);
  return betterAuth.mock.calls.at(-1)?.[0] as {
    plugins: unknown[];
    session: Record<string, unknown>;
    hooks: { after: unknown };
    emailAndPassword: { sendResetPassword?: unknown };
    emailVerification: {
      sendVerificationEmail: (args: {
        user: { email: string; name: string };
        url: string;
      }) => Promise<void>;
    };
  };
}

const user = { email: "ada@example.com", name: "Ada" };

beforeEach(() => {
  betterAuth.mockClear();
  sendEmail.mockClear();
  allowOncePer.mockClear();
  allowOncePer.mockResolvedValue(true);
});

afterEach(() => {
  vi.resetModules();
});

describe("auth", () => {
  it("offers no password reset where no email can be sent", async () => {
    const options = await loadOptions(false);

    // Better Auth answers `/request-password-reset` with
    // RESET_PASSWORD_DISABLED when the function is missing, rather than
    // minting a token and failing the send.
    expect(options.emailAndPassword.sendResetPassword).toBeUndefined();
  });

  it("sends the reset email where it can be delivered", async () => {
    const options = await loadOptions(true);

    expect(options.emailAndPassword.sendResetPassword).toBeTypeOf("function");
  });

  it("sends one verification email per address per window", async () => {
    const options = await loadOptions(true);
    const send = options.emailVerification.sendVerificationEmail;

    await send({ user, url: "https://app.example.com/verify?token=a" });
    expect(allowOncePer).toHaveBeenCalledWith(
      "verification-email:ada@example.com",
      60,
    );
    expect(sendEmail).toHaveBeenCalledTimes(1);

    allowOncePer.mockResolvedValue(false);
    await send({ user, url: "https://app.example.com/verify?token=b" });
    expect(sendEmail).toHaveBeenCalledTimes(1);
  });

  it("runs the application's plugins before tanstackStartCookies", async () => {
    const options = await loadOptions(true, { plugins: ["admin"] });

    // Better Auth's TanStack Start integration sets the cookies other
    // plugins' responses carry, so it has to come last.
    expect(options.plugins).toEqual(["admin", "tanstackStartCookies"]);
  });

  it("merges a section the package sets rather than replacing it", async () => {
    const options = await loadOptions(true, {
      session: { expiresIn: 60 },
    });

    expect(options.session).toMatchObject({
      expiresIn: 60,
      storeSessionInDatabase: true,
      cookieCache: { enabled: true },
    });
  });

  it("keeps the package's after hook alongside the application's", async () => {
    const after = vi.fn();
    const options = await loadOptions(true, { hooks: { after } });

    expect(options.hooks.after).toBeTypeOf("function");
    expect(options.hooks.after).not.toBe(after);
  });
});
