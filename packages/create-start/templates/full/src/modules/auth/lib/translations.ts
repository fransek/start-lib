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
};

export const translations = { en };

export const useAuthTranslations = () => useTranslation(translations);
