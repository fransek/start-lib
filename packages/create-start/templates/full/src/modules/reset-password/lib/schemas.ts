import { getTranslation } from "@fransek/start/i18n";
import z from "zod";
import { translations } from "./translations";

const t = () => getTranslation(translations);

export const newPasswordSchema = z
  .string()
  .min(8, { error: () => t().passwordTooShort });
