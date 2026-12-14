import { useTranslation } from "@fransek/start/i18n";

const en = {
  copyright: (year: number, name: string) => `© ${year} ${name}`,
};

export const translations = { en };

export const useFooterTranslations = () => useTranslation(translations);
