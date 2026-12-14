import type { AuthErrorMessages } from "@fransek/start/auth";
import { useTranslation } from "@fransek/start/i18n";

const en = {
  title: "Choose a new password",
  description: "Enter the password you want to sign in with from now on.",
  password: "New password",
  passwordHint: "At least 8 characters.",
  submit: "Save password",
  resetting: "Resetting password",
  success: "Your password has been changed. Sign in with the new one.",
  invalidTitle: "This link has expired",
  invalidDescription:
    "A reset link works once, and not for long. Ask for a new one from the sign-in page.",
  toForgotPassword: "Ask for a new link",
  toSignIn: "Go to sign in",
  passwordTooShort: "Use at least 8 characters",
};

export const translations = { en };

/** Better Auth's codes for this form, since its own messages are English only. */
export const resetPasswordErrorMessages: AuthErrorMessages = {
  INVALID_TOKEN: {
    en: "This link has expired. Ask for a new one from the sign-in page.",
  },
  PASSWORD_TOO_SHORT: { en: "That password is too short." },
};

export const useResetPasswordTranslations = () => useTranslation(translations);
