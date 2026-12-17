/**
 * The application's Better Auth instance, from `src/start.auth.ts`, for code
 * that may not import that file itself: the API server mounting
 * `auth.handler`, or a module's service calling `auth.api`. Typed by its
 * plugins once registered as `auth`. Server-only.
 */
export { auth } from "../app/auth";
