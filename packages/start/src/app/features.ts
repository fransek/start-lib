import * as features from "virtual:@fransek/start/features";
import type { AppError } from "../error/error";

// The optional features the package itself calls into, as the Vite plugin's
// `auth` and `analytics` options choose them: the real implementations when a
// feature is on, and stand-ins that import nothing when it is off. Importing
// the features directly would put PostHog and Better Auth in every
// application's bundle, and require them installed, whether it uses them or not.

/** `captureAppError` from `analytics/utils`, or nothing without analytics. */
export const captureAppError = features.captureAppError as (
  error: AppError,
  disableDistinctId?: boolean,
) => void;

/** `resetIdentity` from `analytics/utils`, or nothing without analytics. */
export const resetIdentity: () => void = features.resetIdentity;

/** `getClientUser` from `auth/client`, or `null` without auth. */
export const getClientUser = features.getClientUser as () => Promise<{
  id: string;
  name: string;
  email: string;
} | null>;
