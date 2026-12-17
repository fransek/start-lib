import { auth as appAuth } from "virtual:@fransek/start/auth";
import type { RegisteredAuth } from "./register";

/**
 * The application's Better Auth instance, as the Vite plugin resolves it:
 * `src/start.auth.ts`, or `createAuth()` when that file does not exist.
 * Server-only.
 */
export const auth = appAuth as RegisteredAuth;
