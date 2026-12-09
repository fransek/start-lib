import z from "zod";
import { optional, parseEnv } from "./parse";

const clientEnvSchema = z.object({
  VITE_POSTHOG_KEY: optional(z.string()),
  VITE_POSTHOG_HOST: optional(z.url()),
});

/**
 * The `VITE_` variables Vite inlines into the client build, validated. Safe on
 * both sides. A value is fixed when the app is built, so changing one means
 * rebuilding, not restarting.
 */
export const clientEnv = parseEnv(clientEnvSchema, import.meta.env);
