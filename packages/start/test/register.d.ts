import type config from "./app.config";
import type * as dbSchema from "./db-schema";

declare module "../src/app/register" {
  interface Register {
    config: typeof config;
    dbSchema: typeof dbSchema;
  }
}
