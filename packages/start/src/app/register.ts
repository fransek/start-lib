import type { Hono } from "hono";
import type { AppConfig } from "../config/config";

/**
 * Where an application tells the package its own types, the way TanStack
 * Router's `Register` does. Augment it once, beside `app.config.ts`:
 *
 * @example
 * declare module "@fransek/start/app/register" {
 *   interface Register {
 *     config: typeof config;
 *     appType: import("./src/server/app").AppType;
 *     dbSchema: typeof import("./src/db/schema");
 *   }
 * }
 *
 * Each key is optional; an unregistered one falls back to the loosest type
 * that still works, so `Locale` is `string` until `config` is registered.
 */
export interface Register {}

type Registered<TKey extends string, TFallback> = Register extends {
  [K in TKey]: infer T;
}
  ? T
  : TFallback;

export type RegisteredConfig = Registered<"config", AppConfig<string>>;

/** The application's Hono app type, which types the RPC client. */
export type AppType = Registered<"appType", Hono>;

/** The application's Drizzle schema module, which types `db`. */
export type DbSchema = Registered<"dbSchema", Record<string, unknown>>;
