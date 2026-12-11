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

// The swappable components: the application's when it names one in the
// plugin's `components`, the package's `Default*` otherwise. Typed by the
// wrapper that renders each, as the features are.
declare module "virtual:@fransek/start/components/Loading" {
  const Component: unknown;
  export default Component;
}
declare module "virtual:@fransek/start/components/AppErrorComponent" {
  const Component: unknown;
  export default Component;
}
declare module "virtual:@fransek/start/components/ErrorReference" {
  const Component: unknown;
  export default Component;
}
declare module "virtual:@fransek/start/components/LinkEmail" {
  const Component: unknown;
  export default Component;
}
