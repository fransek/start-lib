import { createElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ServerEnv } from "../env/server";

const env: Partial<ServerEnv> = {};
const send = vi.fn();

vi.mock("../env/server", () => ({ serverEnv: env }));
vi.mock("resend", () => ({
  Resend: vi.fn(function () {
    return { emails: { send } };
  }),
}));

const message = {
  to: "ada@example.com",
  subject: "Hello",
  react: createElement("p", null, "Plain body"),
};

const Broken = () => {
  throw new Error("Render failed");
};

const unrenderable = { ...message, react: createElement(Broken) };

// The transport is chosen when the module loads, so each case loads it afresh
// against the environment it sets up.
async function load(next: Partial<ServerEnv>) {
  for (const key of Object.keys(env)) delete env[key as keyof ServerEnv];
  Object.assign(env, next);
  vi.resetModules();
  return import("./email");
}

beforeEach(() => {
  send.mockReset();
});

describe("sendEmail", () => {
  describe("with Resend configured", () => {
    const resendEnv = {
      NODE_ENV: "production",
      RESEND_API_KEY: "re_test",
      EMAIL_FROM: "App <hello@example.com>",
    } as const;

    it("sends the message through Resend from EMAIL_FROM", async () => {
      send.mockResolvedValue({ data: { id: "e_1" }, error: null });
      const { sendEmail, isEmailDelivered } = await load(resendEnv);

      const [error] = await sendEmail(message);

      expect(error).toBeNull();
      expect(isEmailDelivered).toBe(true);
      expect(send).toHaveBeenCalledWith({
        from: "App <hello@example.com>",
        to: message.to,
        subject: message.subject,
        react: message.react,
        text: expect.stringContaining("Plain body"),
      });
    });

    it("returns an EXTERNAL error when Resend refuses", async () => {
      send.mockResolvedValue({
        data: null,
        error: { name: "validation_error", message: "Invalid from" },
      });
      const { sendEmail } = await load(resendEnv);

      const [error] = await sendEmail(message);

      expect(error?.type).toBe("EXTERNAL");
    });

    it("returns a NETWORK error when the request fails", async () => {
      send.mockRejectedValue(new TypeError("fetch failed"));
      const { sendEmail } = await load(resendEnv);

      const [error] = await sendEmail(message);

      expect(error?.type).toBe("NETWORK");
    });

    it("returns a TECHNICAL error without sending when rendering fails", async () => {
      const { sendEmail } = await load(resendEnv);

      const [error] = await sendEmail(unrenderable);

      expect(error?.type).toBe("TECHNICAL");
      expect(send).not.toHaveBeenCalled();
    });
  });

  describe("unconfigured outside production", () => {
    it("writes the plain-text message to the console", async () => {
      const { sendEmail, canSendEmail, isEmailDelivered } = await load({
        NODE_ENV: "development",
      });

      const [error] = await sendEmail(message);

      expect(error).toBeNull();
      expect(send).not.toHaveBeenCalled();
      expect(console.info).toHaveBeenCalledWith(
        [
          "Email to ada@example.com: Hello",
          "Plain body",
          "(Not sent: set RESEND_API_KEY and EMAIL_FROM to send email.)",
        ].join("\n\n"),
      );
      expect(canSendEmail).toBe(true);
      expect(isEmailDelivered).toBe(false);
    });

    it("returns a TECHNICAL error and logs nothing when rendering fails", async () => {
      const { sendEmail } = await load({ NODE_ENV: "development" });

      const [error] = await sendEmail(unrenderable);

      expect(error?.type).toBe("TECHNICAL");
      expect(console.info).not.toHaveBeenCalled();
    });
  });

  it("refuses in production when unconfigured, logging no link", async () => {
    const { sendEmail, canSendEmail } = await load({ NODE_ENV: "production" });

    const [error] = await sendEmail(message);

    expect(error?.type).toBe("TECHNICAL");
    expect(canSendEmail).toBe(false);
    expect(console.info).not.toHaveBeenCalledWith(
      expect.stringContaining("Plain body"),
    );
  });
});
