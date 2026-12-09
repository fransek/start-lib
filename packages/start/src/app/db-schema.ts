import * as appSchema from "virtual:@fransek/start/db-schema";
import type { DbSchema } from "./register";

/** The application's Drizzle schema module, as the Vite plugin resolves it. */
export const schema = appSchema as unknown as DbSchema;
