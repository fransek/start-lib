import type * as dbSchema from "./db-schema";
import type serverPlugins from "./start.auth";
import type clientPlugins from "./start.auth-client";
import type config from "./start.config";

declare module "../src/app/register" {
  interface Register {
    authPlugins: typeof serverPlugins;
    authClientPlugins: typeof clientPlugins;
    config: typeof config;
    dbSchema: typeof dbSchema;
  }
}
