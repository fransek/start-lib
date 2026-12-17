import { authClient as appAuthClient } from "virtual:@fransek/start/auth-client";
import type { RegisteredAuthClient } from "./register";

/**
 * The application's Better Auth browser client, as the Vite plugin resolves
 * it: `src/start.auth-client.ts`, or `createAuthClient()` when that file does
 * not exist.
 */
export const authClient = appAuthClient as RegisteredAuthClient;
