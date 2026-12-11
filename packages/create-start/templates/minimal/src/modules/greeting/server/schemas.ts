import { getTranslation } from "@fransek/start/i18n";
import z from "zod";
import { translations } from "../lib/translations";

export const MAX_NAME_LENGTH = 40;

const t = () => getTranslation(translations);

/** The form validates the same field, so the two cannot disagree. */
export const greetingQuerySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: () => t().nameEmpty })
    .max(MAX_NAME_LENGTH, { error: () => t().nameTooLong(MAX_NAME_LENGTH) }),
});
