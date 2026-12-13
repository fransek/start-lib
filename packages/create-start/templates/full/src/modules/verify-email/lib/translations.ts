import { useTranslation } from "@fransek/start/i18n";

const en = {
  verifiedTitle: "Your email is verified",
  verifiedDescription:
    "Thanks for confirming. You're signed in and good to go.",
  continue: "Continue",
  failedTitle: "This link didn't work",
  failedDescription:
    "Verification links work once and expire after a while. Sign in and we'll email you a new one.",
  toSignIn: "Go to sign in",
};

export const translations = { en };

export const useVerifyEmailTranslations = () => useTranslation(translations);
