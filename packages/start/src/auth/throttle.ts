import { ResultAsync } from "evercatch";
import { AppError } from "../error/error";
import { redis } from "../redis/redis";

const KEY_PREFIX = "throttle:";

const expiries = new Map<string, number>();

function allowInMemory(key: string, seconds: number) {
  const now = Date.now();
  const expiry = expiries.get(key);
  if (expiry !== undefined && expiry > now) {
    return false;
  }

  // Swept on use rather than on a timer: a timer would keep a serverless
  // instance's event loop alive, and nothing else reads this map.
  for (const [stale, staleExpiry] of expiries) {
    if (staleExpiry <= now) {
      expiries.delete(stale);
    }
  }

  expiries.set(key, now + seconds * 1000);
  return true;
}

/**
 * Whether `key` has been free for `seconds`, taking it for that long when it
 * has: the first caller in a window gets `true` and every later one `false`.
 *
 * Counted in Redis when it is configured, and otherwise in memory, where on
 * Vercel each warm instance counts on its own — the same trade-off as Better
 * Auth's rate limiter. A Redis failure allows the call rather than refusing it,
 * so a store that is down degrades the throttle instead of breaking what it
 * guards; reach for this only where that is the safer way to fail.
 */
export async function allowOncePer(
  key: string,
  seconds: number,
): Promise<boolean> {
  if (!redis) {
    return allowInMemory(key, seconds);
  }

  const [error, result] = await ResultAsync.from(
    redis.set(KEY_PREFIX + key, "", { nx: true, ex: seconds }),
    (e) =>
      AppError.from(e, AppError.Type.EXTERNAL, {
        description: "Throttling",
        // Degraded, not failed: the caller goes ahead regardless.
        severity: AppError.Severity.WARNING,
      }),
  );

  return error ? true : result === "OK";
}
