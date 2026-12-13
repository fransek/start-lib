import { useTranslation } from "@fransek/start/i18n";

const en = {
  title: "Your account",
  description: "Only you can see this page.",
  name: "Name",
  email: "Email",
};

export const translations = { en };

export const useAccountTranslations = () => useTranslation(translations);
