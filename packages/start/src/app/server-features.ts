import type { Result } from "evercatch";
import * as features from "virtual:@fransek/start/server-features";
import type { SessionUser } from "../auth/session";
import type { AppError } from "../error/error";

// The server half of `app/features`, apart so the browser never loads it.

/** `distinctIdFromRequest` from `analytics/cookie`, or `undefined` without analytics. */
export const distinctIdFromRequest = features.distinctIdFromRequest as (
  request: Request,
) => string | undefined;

/** `userFromRequest` from `auth/session`, or no user without auth. */
export const userFromRequest = features.userFromRequest as (
  request: Request,
) => Promise<Result<SessionUser | null, AppError>>;
