import z from "zod";
import { enabledFeatures } from "../app/enabled-features";
import { optional, parseEnv } from "./parse";

/** The features that change which variables are required. */
export type EnvFeatures = { auth: boolean };

function serverEnvSchema(production: boolean, features: EnvFeatures) {
  const authSecret = z.string().min(32);
  return z
    .object({
      NODE_ENV: optional(z.enum(["development", "production", "test"])),
      // Auth stores its users there, so with it on this is checked at boot.
      // Without it an application may have no database at all, and `db/db`
      // checks for it when first imported instead.
      DATABASE_URL: features.auth ? z.url() : optional(z.url()),
      // Better Auth falls back to a built-in secret outside production, which is
      // what lets `pnpm dev` run with an empty `.env.local`. In production it
      // refuses that secret, but only on the first request; this says so at boot.
      BETTER_AUTH_SECRET:
        production && features.auth ? authSecret : optional(authSecret),
      BETTER_AUTH_URL: optional(z.url()),
      VERCEL_ENV: optional(z.enum(["production", "preview", "development"])),
      // Hostnames without a scheme, as Vercel sets them.
      VERCEL_URL: optional(z.string()),
      VERCEL_BRANCH_URL: optional(z.string()),
      VERCEL_PROJECT_PRODUCTION_URL: optional(z.string()),
      POSTHOG_KEY: optional(z.string()),
      POSTHOG_HOST: optional(z.url()),
      VITE_POSTHOG_KEY: optional(z.string()),
      VITE_POSTHOG_HOST: optional(z.url()),
      // Both or neither, checked below. Without them email is written to the
      // console outside production, and not sent at all in it.
      RESEND_API_KEY: optional(z.string()),
      // A sender on a domain verified with Resend: `App <hello@example.com>`.
      EMAIL_FROM: optional(z.string()),
      UPSTASH_REDIS_REST_URL: optional(z.url()),
      UPSTASH_REDIS_REST_TOKEN: optional(z.string()),
      // The names Upstash gets from the Vercel Marketplace. Read here and
      // folded into the UPSTASH_* pair below, so a store connected the Vercel
      // way is not silently ignored.
      KV_REST_API_URL: optional(z.url()),
      KV_REST_API_TOKEN: optional(z.string()),
    })
    .superRefine(requirePair("RESEND_API_KEY", "EMAIL_FROM"))
    .superRefine(
      requirePair("UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"),
    )
    .superRefine(requirePair("KV_REST_API_URL", "KV_REST_API_TOKEN"))
    .transform(({ KV_REST_API_URL, KV_REST_API_TOKEN, ...env }) => ({
      ...env,
      UPSTASH_REDIS_REST_URL: env.UPSTASH_REDIS_REST_URL ?? KV_REST_API_URL,
      UPSTASH_REDIS_REST_TOKEN:
        env.UPSTASH_REDIS_REST_TOKEN ?? KV_REST_API_TOKEN,
    }));
}

// Half a pair would boot and then fail on the first email, so it is
// reported at boot with the rest.
function requirePair(a: string, b: string) {
  return (env: Record<string, unknown>, ctx: z.RefinementCtx) => {
    const missing = env[a] === undefined ? a : env[b] === undefined ? b : null;
    if (missing && (env[a] !== undefined || env[b] !== undefined)) {
      ctx.addIssue({
        code: "custom",
        path: [missing],
        message: `required when ${missing === a ? b : a} is set`,
      });
    }
  };
}

export type ServerEnv = z.infer<ReturnType<typeof serverEnvSchema>>;

/**
 * Parses a server environment, against the features the application turned
 * on unless told otherwise; exported for tests, which pass their own.
 */
export function parseServerEnv(
  source: Record<string, unknown>,
  features: EnvFeatures = enabledFeatures,
): ServerEnv {
  return parseEnv(
    serverEnvSchema(source.NODE_ENV === "production", features),
    source,
  );
}

/**
 * The server's environment, validated when this module is first imported.
 * Server-only: in client code `process.env` is empty. Read variables from
 * here rather than from `process.env`, so each one is declared in the schema
 * above.
 */
export const serverEnv = parseServerEnv(process.env);
