import { useTranslation } from "@fransek/start/i18n";

const en = {
  home: "Home",
  themeLabel: "Colour theme",
  themeLight: "Light",
  themeDark: "Dark",
  themeAuto: "System",
};

export const translations = { en };

export const useHeaderTranslations = () => useTranslation(translations);
