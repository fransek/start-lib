import { useTranslation } from "@fransek/start/i18n";

const en = {
  home: "Home",
  account: "Account",
  navigation: "Main",
  menu: "Menu",
  openMenu: "Open menu",
  accountMenu: (name: string) => `Account menu for ${name}`,
  themeLabel: "Colour theme",
  themeLight: "Light",
  themeDark: "Dark",
  themeAuto: "System",
  signIn: "Sign in",
  signOut: "Sign out",
};

export const translations = { en };

export const useHeaderTranslations = () => useTranslation(translations);
