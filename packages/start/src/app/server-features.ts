import type { Result } from "evercatch";
import * as features from "virtual:@fransek/start/server-features";
import type { AuthSession } from "../auth/session";
import type { AppError } from "../error/error";

// The server half of `app/features`, apart so the browser never loads it.

/** `distinctIdFromRequest` from `analytics/cookie`, or `undefined` without analytics. */
export const distinctIdFromRequest = features.distinctIdFromRequest as (
  request: Request,
) => string | undefined;

/** `sessionFromRequest` from `auth/session`, or no session without auth. */
export const sessionFromRequest = features.sessionFromRequest as (
  request: Request,
) => Promise<Result<AuthSession | null, AppError>>;
