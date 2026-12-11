import { getTranslation } from "@fransek/start/i18n";
import z from "zod";
import { translations } from "../lib/translations";

export const MAX_TODO_LENGTH = 200;

const t = () => getTranslation(translations);

/** The form validates the same field, so the two cannot disagree. */
export const createTodoSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { error: () => t().todoEmpty })
    .max(MAX_TODO_LENGTH, { error: () => t().todoTooLong(MAX_TODO_LENGTH) }),
});

export const updateTodoSchema = z.object({
  completed: z.boolean(),
});

/** A todo's path id. Coerced, since a path segment is always a string. */
export const todoParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});
