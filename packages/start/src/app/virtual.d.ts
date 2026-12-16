// Resolved by the Vite plugin (`@fransek/start/vite/plugin`) to the
// application's own files, and by the package's Vitest config to its test
// fixtures. Typed loosely here: the precise types come from `Register`.
declare module "virtual:@fransek/start/config" {
  const config: unknown;
  export default config;
}
declare module "virtual:@fransek/start/translations" {
  export const translations: unknown;
}
declare module "virtual:@fransek/start/db-schema" {
  const schema: Record<string, unknown>;
  export = schema;
}

// App-owned instances. The package only consumes the standard session and
// sign-out methods. Plugin-specific types stay with the application.
declare module "virtual:@fransek/start/auth" {
  import type { Auth } from "better-auth";

  export const auth: Auth | null;
}
declare module "virtual:@fransek/start/auth-client" {
  import type { createAuthClient } from "better-auth/react";

  export const authClient: ReturnType<typeof createAuthClient> | null;
}

// The optional features, typed by their wrappers: `app/features.ts`,
// `app/server-features.ts` and `app/enabled-features.ts`.
declare module "virtual:@fransek/start/features" {
  export const captureAppError: (...args: never[]) => unknown;
  export const resetIdentity: () => void;
  export const getClientUser: (...args: never[]) => unknown;
}
declare module "virtual:@fransek/start/server-features" {
  export const distinctIdFromRequest: (...args: never[]) => unknown;
  export const userFromRequest: (...args: never[]) => unknown;
}
declare module "virtual:@fransek/start/enabled-features" {
  export const auth: boolean;
  export const analytics: boolean;
}
declare module "virtual:@fransek/start/components" {
  const components: unknown;
  export default components;
}
