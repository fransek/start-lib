import { serverEnv } from "../env/server";

const https = (host: string | undefined) =>
  host ? "https://" + host : undefined;

const VERCEL_URL = https(serverEnv.VERCEL_URL);
const VERCEL_BRANCH_URL = https(serverEnv.VERCEL_BRANCH_URL);
const VERCEL_PROJECT_PRODUCTION_URL = https(
  serverEnv.VERCEL_PROJECT_PRODUCTION_URL,
);

/**
 * The origin the app serves itself from: the production domain in production,
 * otherwise `BETTER_AUTH_URL` or the deployment's own URL, so a preview
 * deployment points at itself rather than at production.
 */
export const baseURL =
  serverEnv.VERCEL_ENV === "production" && VERCEL_PROJECT_PRODUCTION_URL
    ? VERCEL_PROJECT_PRODUCTION_URL
    : serverEnv.BETTER_AUTH_URL || VERCEL_URL || "http://localhost:3000";

/**
 * Every origin the app may be reached on, which is also every origin allowed
 * to call it: Better Auth checks requests against these, and so does CORS.
 */
export const trustedOrigins = [
  baseURL,
  VERCEL_URL,
  VERCEL_BRANCH_URL,
  VERCEL_PROJECT_PRODUCTION_URL,
].filter((origin) => origin !== undefined);
