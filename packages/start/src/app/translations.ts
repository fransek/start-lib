import { translations as appTranslations } from "virtual:@fransek/start/translations";
import type { ErrorTypeDisplayMessageMap } from "../error/types";
import type { Locale } from "../i18n/config";

/**
 * Every string the package itself shows a user. An application supplies one
 * set per locale in its `start.translations.ts`, exported as `translations`:
 *
 * @example
 * export const translations = { en } satisfies Translations;
 */
export interface LibTranslations {
  /**
   * The module shell's own copy: the error fallback, the router's error
   * component and not-found page, the default pending state and `toast.error`.
   */
  shell: {
    /** Shown in turn while a pending state lasts. */
    loading: string[];
    errorTitle: string;
    errorRetry: string;
    /** The label of the button that copies the error's reference id. */
    copyId: string;
    /** That button's label for a moment after it has copied the id. */
    idCopied: string;
    /** The title of the dialog that shows the id when copying it fails. */
    copyFailedTitle: string;
    /** That dialog's message, above the id. */
    copyFailedMessage: string;
    notFoundTitle: string;
    notFoundMessage: string;
    notFoundHome: string;
  };
  /**
   * What `AppError` shows when given no `displayMessage`. Keep them generic:
   * they are reachable from anywhere and must not leak internals.
   */
  errors: ErrorTypeDisplayMessageMap;
  /** The emails Better Auth sends, rendered by `auth/emails`. */
  emails: {
    verifySubject: string;
    verifyIntro: string;
    verifyAction: string;
    resetSubject: string;
    resetIntro: (name: string, expiry: string) => string;
    resetAction: string;
    existingSubject: string;
    existingIntro: (name: string) => string;
    existingAction: string;
    ignore: string;
  };
}

export type Translations = Record<Locale, LibTranslations>;

/** The application's `start.translations.ts`, as the Vite plugin resolves it. */
export const translations = appTranslations as Translations;
