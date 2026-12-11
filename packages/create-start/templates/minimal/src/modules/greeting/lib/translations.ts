import { useTranslation } from "@fransek/start/i18n";

const en = {
  eyebrow: "Your app is running",
  failedTitle: "That did not work",
  description:
    "That greeting came from the API: the greeting module's controller and service, called through the typed RPC client by its own view.",
  nameLabel: "Your name",
  namePlaceholder: "Ada",
  greet: "Greet me",
  tryError: "Try a failure",
  nameEmpty: "Write a name first",
  nameTooLong: (max: number) => `A name can be at most ${max} characters`,
};

export const translations = { en };

export const useGreetingTranslations = () => useTranslation(translations);
