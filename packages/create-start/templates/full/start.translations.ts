import type { Translations } from "@fransek/start/app";
import { englishTranslations } from "@fransek/start/app";

// The strings the package shows a user: the error fallback, error messages and
// the emails auth sends. One entry per locale in `start.config.ts`; start a new
// one by copying `englishTranslations` and translating it.
export const translations = {
  en: englishTranslations,
} satisfies Translations;
