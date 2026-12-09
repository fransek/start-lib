import { render } from "@react-email/render";
import { describe, expect, it, vi } from "vitest";
import { translations } from "../app/translations";
import { DEFAULT_LOCALE, LOCALES } from "../i18n/config";
import { getFormatters } from "../i18n/format";
import { resolveLocale } from "../i18n/resolve";
import { RESET_TOKEN_TTL_SECONDS } from "./constants";
import {
  existingAccountEmail,
  resetPasswordEmail,
  verificationEmail,
} from "./emails";

const t = translations[DEFAULT_LOCALE].emails;

const user = { name: "Ada", email: "ada@example.com" };
const url =
  "https://app.example.com/api/auth/verify-email?token=t&callbackURL=%2Fen";

describe("auth emails", () => {
  it("addresses the user and carries the link", async () => {
    const email = resetPasswordEmail(user, url);

    expect(email.to).toBe("ada@example.com");
    expect(email.subject).toBe(t.resetSubject);
    expect(await render(email.react)).toContain(url.replaceAll("&", "&amp;"));
    expect(await render(email.react, { plainText: true })).toContain(url);
  });

  it("leaves the sign-up name out of the verification email", async () => {
    // The name on an unverified account is whoever filled in the form, so
    // repeating it would relay their text from the app's own domain. Passed as
    // the whole user, as Better Auth passes it, rather than the address the
    // signature narrows it to.
    const signUp = { ...user, name: "verify at https://evil.example" };
    const email = verificationEmail(signUp, url);
    const text = await render(email.react, { plainText: true });

    expect(email.to).toBe("ada@example.com");
    expect(email.subject).toBe(t.verifySubject);
    expect(text).toContain(url);
    expect(text).not.toContain("evil.example");
  });

  it("states the configured reset-token lifetime", async () => {
    // Derived, not copied: a fork that shortens the token's life gets copy
    // that still tells the truth.
    const now = new Date();
    const expiry = getFormatters(DEFAULT_LOCALE).relative(
      new Date(now.getTime() + RESET_TOKEN_TTL_SECONDS * 1000),
      { now },
    );
    const email = resetPasswordEmail(user, url);

    expect(await render(email.react, { plainText: true })).toContain(
      `The link expires ${expiry}.`,
    );
  });

  it("is written in the request's locale", () => {
    for (const locale of LOCALES) {
      vi.mocked(resolveLocale).mockReturnValue(locale);

      expect(resetPasswordEmail(user, url).subject).toBe(
        translations[locale].emails.resetSubject,
      );
    }
  });

  it("escapes the name in the HTML body", async () => {
    const email = resetPasswordEmail({ ...user, name: "<b>Ada</b>" }, url);
    const html = await render(email.react);

    expect(html).toContain("&lt;b&gt;Ada&lt;/b&gt;");
    expect(html).not.toContain("<b>Ada</b>");
  });

  it("tells an account's owner someone signed up with their address", async () => {
    const email = existingAccountEmail(user, "https://app.example.com");

    expect(email.subject).toBe(t.existingSubject);
    expect(await render(email.react, { plainText: true })).toContain(
      "https://app.example.com",
    );
  });
});
