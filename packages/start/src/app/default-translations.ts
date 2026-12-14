import type { ErrorTypeDisplayMessageMap } from "../error/types";
import { LOCALES } from "../i18n/config";
import type { LibTranslations, Translations } from "./translations";

/**
 * The package's own strings in English. An application without an
 * `start.translations.ts` gets these for every locale; one with it can spread
 * them and override what it wants to word differently.
 */
export const englishTranslations: LibTranslations = {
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
  emails: {
    verifySubject: "Verify your email address",
    // No greeting by name: the account is unverified, so its name is whatever
    // whoever filled in the sign-up form chose.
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
 * What the Vite plugin serves as the application's translations when it has
 * no `start.translations.ts`: English, whatever the locale.
 */
export const defaultTranslations = Object.fromEntries(
  LOCALES.map((locale) => [locale, englishTranslations]),
) as Translations;
