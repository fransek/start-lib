import type * as dbSchema from "./db-schema";
import type config from "./start.config";

declare module "../src/app/register" {
  interface Register {
    config: typeof config;
    dbSchema: typeof dbSchema;
  }
}
