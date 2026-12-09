import { serverEnv } from "../env/server";

/**
 * The project key as the **server** sees it. `VITE_` variables are a client-build
 * convention that Vite substitutes at build time, and nothing guarantees the host
 * exposes them to the running process — reading one here gave a `posthog-node`
 * client with no key, and a `ph_undefined_posthog` cookie name that never
 * matched, so every server-side error was captured anonymously.
 *
 * Set `POSTHOG_KEY` on the server, to the same project key as
 * `VITE_POSTHOG_KEY`: the cookie the browser writes is named after it. The
 * `VITE_` fallback keeps existing setups working.
 */
export const POSTHOG_KEY = serverEnv.POSTHOG_KEY || serverEnv.VITE_POSTHOG_KEY;

/** Host for the server-side client, matching `POSTHOG_KEY`'s project. */
export const POSTHOG_HOST =
  serverEnv.POSTHOG_HOST || serverEnv.VITE_POSTHOG_HOST;
