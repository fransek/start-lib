import type { Translations } from "../src/app/translations";
import type { ErrorTypeDisplayMessageMap } from "../src/error/types";

const en = {
  /**
   * The module shell's own copy: the error fallback, the router's error
   * component, the default pending state and `toast.error`. Kept apart from a
   * feature's translations because the shell is what renders when a feature
   * cannot, so its copy belongs to the shell and not to whatever failed.
   */
  shell: {
    loading: ["Loading...", "Still loading..."],
    errorTitle: "Something went wrong",
    errorRetry: "Try again",
    copyId: "Copy error reference ID",
    idCopied: "Copied",
    copyFailedTitle: "Couldn't copy the ID",
    copyFailedMessage: "Select the ID below and copy it yourself.",
    notFoundTitle: "Page not found",
    notFoundMessage: "The page you are looking for does not exist.",
    notFoundHome: "Go to the home page",
  },
  /**
   * What `AppError` shows when given no `displayMessage`. Generic by design:
   * they are reachable from anywhere and must not leak internals. A type has
   * its own message only if that tells the user what to do next; the rest share
   * `default` on purpose.
   */
  errors: {
    default: "An unexpected error occurred",
    AUTH: "Please sign in and try again",
    FORBIDDEN: "You do not have permission to do that",
    VALIDATION: "Check your input and try again",
    NOT_FOUND: "We couldn't find that",
    NETWORK: "Couldn't reach the server. Please try again.",
    TIMEOUT: "That took too long. Please try again.",
    PAYLOAD_TOO_LARGE: "The request is too large",
    RATE_LIMITED: "Too many requests. Please wait a moment and try again.",
    CONFLICT: "That conflicts with existing data. Refresh and try again.",
    UNAVAILABLE:
      "The service is temporarily unavailable. Please try again shortly.",
  } satisfies ErrorTypeDisplayMessageMap,
  /** The emails Better Auth sends, rendered by `#/lib/auth/emails`. */
  emails: {
    verifySubject: "Verify your email address",
    // No greeting by name: the account is unverified, so its name is whatever
    // whoever filled in the sign-up form chose, and this email is sent from the
    // app's own verified domain to an address they do not control.
    verifyIntro:
      "Confirm that this is your email address to finish setting up your account.",
    verifyAction: "Verify email",
    resetSubject: "Reset your password",
    resetIntro: (name: string, expiry: string) =>
      `Hi ${name}, someone asked to reset the password for your account. If it was you, choose a new one below. The link expires ${expiry}.`,
    resetAction: "Choose a new password",
    existingSubject: "You already have an account",
    existingIntro: (name: string) =>
      `Hi ${name}, someone just tried to create an account with this email address, but you already have one. Sign in instead, or reset your password from the sign-in page if you have forgotten it.`,
    existingAction: "Go to the app",
    ignore: "If you did not ask for this, you can ignore this email.",
  },
};

/**
 * Every string `src/lib` itself shows a user, in one place so a fork adding or
 * rewording a locale has one file to edit. It lives beside `start.config.ts`
 * rather than in `src/lib` because the fork owns it: `src/lib` is the
 * template's, and stays mergeable with `pnpm template:update` only while a
 * fork leaves it alone. Read as `#translations`.
 *
 * Features keep their own copy in their module's `lib/translations.ts`; this
 * is only what the shared packages render. Each package reads its own section.
 */
export const translations = { en } satisfies Translations;
