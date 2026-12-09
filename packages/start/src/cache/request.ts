import { getRequestContext } from "../request/context";

export interface MemoizeOptions<TArgs extends unknown[]> {
  /** The key for a call. Defaults to its arguments as JSON. */
  key?: (...args: TArgs) => string;
}

/**
 * `fn` with its promises shared for the rest of the current server request —
 * the form for a server read that several layers or modules make while
 * handling one request. A value every request may need, such as the session,
 * belongs on the request context instead; see `@fransek/start/request/context`.
 *
 * Unlike `createPromiseCache` this is safe on the server, because the store
 * lives on the request and goes with it: nothing is shared between users and
 * nothing can go stale across requests. It can within one, though, so don't
 * wrap a read whose answer the same request may change by writing.
 *
 * A pending call is shared, and a rejection is dropped so the next caller
 * retries. A resolved `err` result is kept: every caller in the request sees
 * the same failure, and it is reported once. Outside a request, every call
 * runs `fn`.
 */
export function memoize<TArgs extends unknown[], T>(
  fn: (...args: TArgs) => Promise<T>,
  options: MemoizeOptions<TArgs> = {},
): (...args: TArgs) => Promise<T> {
  const { key = (...args: TArgs) => JSON.stringify(args) } = options;
  // Identity rather than `fn.name`: names repeat across modules — two
  // repositories here both have a `getUser` — and a minifier can rename them.
  const id = {};

  return (...args) => {
    const memo = getRequestContext()?.memo;
    if (!memo) return fn(...args);

    let entries = memo.get(id);
    if (!entries) {
      entries = new Map();
      memo.set(id, entries);
    }

    const memoKey = key(...args);
    const cached = entries.get(memoKey) as Promise<T> | undefined;
    if (cached) return cached;

    const promise = fn(...args);
    entries.set(memoKey, promise);
    promise.catch(() => {
      if (entries.get(memoKey) === promise) entries.delete(memoKey);
    });
    return promise;
  };
}
