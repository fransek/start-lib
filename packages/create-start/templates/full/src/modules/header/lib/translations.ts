import { useTranslation } from "@fransek/start/i18n";

const en = {
  home: "Home",
  themeLabel: "Colour theme",
  themeLight: "Light",
  themeDark: "Dark",
  themeAuto: "System",
  signIn: "Sign in",
  signOut: "Sign out",
};

export const translations = { en };

export const useHeaderTranslations = () => useTranslation(translations);
