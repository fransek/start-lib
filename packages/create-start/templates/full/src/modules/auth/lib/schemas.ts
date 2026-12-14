import { getTranslation } from "@fransek/start/i18n";
import z from "zod";
import { translations } from "./translations";

const t = () => getTranslation(translations);

/** One schema per field, since each `Field` validates its own value. */
export const authSchema = {
  name: z
    .string()
    .trim()
    .min(1, { error: () => t().nameRequired }),
  email: z
    .string()
    .trim()
    .min(1, { error: () => t().emailRequired })
    .pipe(z.email({ error: () => t().emailInvalid })),
  // Signing in only asks for something: an account made before a longer
  // minimum must still be able to sign in and change its password.
  password: z.string().min(1, { error: () => t().passwordRequired }),
  newPassword: z.string().min(8, { error: () => t().passwordTooShort }),
};
