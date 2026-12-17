import type { BetterAuthClientOptions } from "better-auth";
import { createAuthClient as createBetterAuthClient } from "better-auth/react";

/**
 * The Better Auth browser client, with the package's defaults: it talks to
 * the origin the app is served from, so it needs no base URL. Call it once,
 * in `src/start.auth-client.ts`, and export the result as `authClient`, with
 * the client half of each plugin `createAuth` was given. The package's own
 * calls (`signOut`) go through that instance, and `Register` types it.
 *
 * Import it by path, `@fransek/start/auth/create-client`, not from the
 * `@fransek/start/auth` barrel: the barrel imports the application's client,
 * so the client importing the barrel back would read this before it exists.
 *
 * @example
 * import { createAuthClient } from "@fransek/start/auth/create-client";
 * import { adminClient } from "better-auth/client/plugins";
 *
 * export const authClient = createAuthClient({ plugins: [adminClient()] });
 */
export function createAuthClient<
  const TOptions extends BetterAuthClientOptions = {},
>(options?: TOptions) {
  return createBetterAuthClient<TOptions>(options);
}

/** The client `createAuthClient` returns without options. */
export type StartAuthClient = ReturnType<typeof createAuthClient<{}>>;
