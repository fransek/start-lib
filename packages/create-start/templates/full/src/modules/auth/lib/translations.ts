import type { AuthErrorMessages } from "@fransek/start/auth";
import { useTranslation } from "@fransek/start/i18n";

const en = {
  signInTitle: "Welcome back",
  signInDescription: "Sign in to your account.",
  signUpTitle: "Create an account",
  signUpDescription: "It takes an email address and a password.",
  name: "Name",
  email: "Email",
  password: "Password",
  passwordHint: "At least 8 characters.",
  signIn: "Sign in",
  signUp: "Create account",
  toSignUp: "No account yet? Create one",
  toSignIn: "Have an account? Sign in",
  signingIn: "Signing in",
  signingUp: "Signing up",
  checkEmail: "Check your email for a link to verify your address.",
  forgotPasswordTitle: "Reset your password",
  forgotPasswordDescription:
    "Enter your email address and we will send you a link to choose a new password.",
  sendResetLink: "Send reset link",
  requestingReset: "Requesting a password reset",
  resetLinkSent: "If an account uses that address, a reset link is on its way.",
  toForgotPassword: "Forgot your password?",
  backToSignIn: "Back to sign in",
  nameRequired: "Enter your name",
  emailRequired: "Enter your email address",
  emailInvalid: "Enter a valid email address",
  passwordRequired: "Enter your password",
  passwordTooShort: "Use at least 8 characters",
};

export const translations = { en };

/**
 * What the sign-in and sign-up forms show for the Better Auth error codes they
 * can provoke. Matched by code, not status: a 401 from sign-in is usually a
 * wrong email or password, but Better Auth also answers 401 when it fails to
 * create the session. A code not listed here falls back to the `AUTH` type's
 * default.
 */
export const authErrorMessages: AuthErrorMessages = {
  INVALID_EMAIL_OR_PASSWORD: { en: "Invalid email or password." },
  INVALID_EMAIL: { en: "That email address is not valid." },
  EMAIL_NOT_VERIFIED: {
    en: "Verify your email to sign in. We have sent you a new link.",
  },
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: {
    en: "An account with that email already exists.",
  },
  PASSWORD_TOO_SHORT: { en: "That password is too short." },
  PASSWORD_TOO_LONG: { en: "That password is too long." },
};

export const useAuthTranslations = () => useTranslation(translations);
