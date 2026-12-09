import { PostHog } from "posthog-node";
import { POSTHOG_HOST, POSTHOG_KEY } from "./config";

/**
 * Server-only: importing it into client code pulls in the Node SDK and reads
 * `process.env`. `captureAppError` picks this or `posthog-js` per environment.
 */
export const phServerClient = new PostHog(POSTHOG_KEY ?? "", {
  host: POSTHOG_HOST,
  flushAt: 1,
  flushInterval: 0,
});
