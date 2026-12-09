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
