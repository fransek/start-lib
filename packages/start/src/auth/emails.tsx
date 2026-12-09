import { translations } from "../app/translations";
import type { EmailMessage } from "../email/email";
import { LinkEmail } from "../email/link-email";
import { getFormatters } from "../i18n/format";
import { getLocale, getTranslation } from "../i18n/translation";
import { RESET_TOKEN_TTL_SECONDS } from "./constants";

type Recipient = { name: string; email: string };

function linkEmail(
  email: string,
  subject: string,
  intro: string,
  action: string,
  url: string,
  footer: string,
): EmailMessage {
  return {
    to: email,
    subject,
    // Called rather than rendered as JSX, as Resend's guide does: the element
    // is rendered once, by the transport.
    react: LinkEmail({
      lang: getLocale(),
      preview: subject,
      intro,
      action: { label: action, href: url },
      footer,
    }),
  };
}

/**
 * The email Better Auth sends to confirm an address. Written in the locale of
 * the request that triggered it — the sign-up or sign-in form the user was on.
 *
 * Takes no name, because the account it confirms is unverified: the sign-up
 * form accepts any name, from whoever filled it in, and this email carries the
 * forker's own sending domain to an address that person need not own.
 */
export function verificationEmail(to: { email: string }, url: string) {
  const t = getTranslation(translations).emails;
  return linkEmail(
    to.email,
    t.verifySubject,
    t.verifyIntro,
    t.verifyAction,
    url,
    t.ignore,
  );
}

/** The email Better Auth sends with a password reset link. */
export function resetPasswordEmail(to: Recipient, url: string) {
  const t = getTranslation(translations).emails;
  // One clock read for both: taking `now` after the deadline would leave the
  // gap a hair under the lifetime, which reads as "in 59 minutes".
  const now = new Date();
  const expiresAt = new Date(now.getTime() + RESET_TOKEN_TTL_SECONDS * 1000);
  return linkEmail(
    to.email,
    t.resetSubject,
    t.resetIntro(to.name, getFormatters().relative(expiresAt, { now })),
    t.resetAction,
    url,
    t.ignore,
  );
}

/**
 * The email an account's owner gets when someone signs up with their address,
 * since the sign-up form itself answers as if it had worked.
 */
export function existingAccountEmail(to: Recipient, url: string) {
  const t = getTranslation(translations).emails;
  return linkEmail(
    to.email,
    t.existingSubject,
    t.existingIntro(to.name),
    t.existingAction,
    url,
    t.ignore,
  );
}
