import type { Tracked } from "../utils/promises";
import { track } from "../utils/promises";

export interface PromiseCacheOptions<T> {
  /** How long an entry is served after it was created, in ms. Unbounded if omitted. */
  maxAge?: number;
  /**
   * Whether a fulfilled value may stay cached. A loader reports failure as an
   * `err` value rather than a rejection, and keeping one would hand a retry the
   * same failure back — pass `([error]) => !error` for those.
   */
  shouldCache?: (value: T) => boolean;
}

export interface PromiseCache<T> {
  /**
   * The cached promise for `key`, or the one `create` returns, tracked and
   * stored under `tags`. A hit is the same object as before, so `use` reads a
   * settled entry without suspending.
   */
  get: (
    key: string,
    create: () => Promise<T>,
    tags?: readonly string[],
  ) => Tracked<T>;
  delete: (key: string) => void;
  /** Drops every entry stored under any of `tags`. */
  deleteTagged: (tags: readonly string[]) => void;
  clear: () => void;
}

const caches = new Set<PromiseCache<unknown>>();

/**
 * Empties every promise cache, because a cache is keyed by its arguments alone
 * and a loader's result can depend on who is asking: an entry from before a
 * sign-in or sign-out is someone else's view. `useReloadSession` calls it with
 * everything else a session change needs, so reach for that instead.
 */
export function clearPromiseCaches() {
  for (const cache of caches) cache.clear();
}

/**
 * Drops every cached entry, in every cache, stored under any of `tags` — the
 * way a write says what it changed without knowing who has that data cached.
 */
export function invalidateTags(...tags: string[]) {
  for (const cache of caches) cache.deleteTagged(tags);
}

interface Entry<T> {
  promise: Tracked<T>;
  expiresAt: number;
  tags: ReadonlySet<string>;
}

/**
 * An in-memory cache of promises, keyed by string, for the browser only: on the
 * server every `get` runs `create`, since a module-level cache there would be
 * shared by every request and serve one user's data to another.
 *
 * A pending entry is shared too, so concurrent callers make one request.
 * Rejections are dropped rather than cached. Every cache is emptied by
 * `clearPromiseCaches`, and tagged entries by `invalidateTags`.
 */
export function createPromiseCache<T>(
  options: PromiseCacheOptions<T> = {},
): PromiseCache<T> {
  const { maxAge = Infinity, shouldCache } = options;
  const entries = new Map<string, Entry<T>>();

  function evict(key: string, promise: Tracked<T>) {
    // Only this entry: it may have been replaced while it was pending.
    if (entries.get(key)?.promise === promise) entries.delete(key);
  }

  // Expiry is otherwise only noticed when a key is read again, and most keys —
  // a profile id, say — never are.
  function sweep(now: number) {
    for (const [key, entry] of entries) {
      if (now >= entry.expiresAt) entries.delete(key);
    }
  }

  const cache: PromiseCache<T> = {
    get(key, create, tags = []) {
      if (typeof window === "undefined") return track(create());

      const now = Date.now();
      const entry = entries.get(key);
      if (entry && now < entry.expiresAt) return entry.promise;

      sweep(now);
      const promise = track(create());
      entries.set(key, {
        promise,
        expiresAt: now + maxAge,
        tags: new Set(tags),
      });
      promise.then(
        (value) => {
          if (shouldCache && !shouldCache(value)) evict(key, promise);
        },
        () => evict(key, promise),
      );
      return promise;
    },
    delete: (key) => void entries.delete(key),
    deleteTagged(tags) {
      for (const [key, entry] of entries) {
        if (tags.some((tag) => entry.tags.has(tag))) entries.delete(key);
      }
    },
    clear: () => entries.clear(),
  };

  caches.add(cache as PromiseCache<unknown>);
  return cache;
}

export interface CachePromisesOptions<
  TArgs extends unknown[],
  T,
> extends PromiseCacheOptions<T> {
  /** The cache key for a call. Defaults to its arguments as JSON. */
  key?: (...args: TArgs) => string;
  /**
   * What a call's data is about: fixed, or worked out from its arguments, so
   * one profile can be invalidated without every other one going with it.
   */
  tags?: readonly string[] | ((...args: TArgs) => readonly string[]);
}

/**
 * `fn` with its promises cached by `key(...args)` — the form for wrapping a
 * loader. `invalidate` drops one entry, or all of them with no arguments.
 */
export function cachePromises<TArgs extends unknown[], T>(
  fn: (...args: TArgs) => Promise<T>,
  options: CachePromisesOptions<TArgs, T> = {},
) {
  const {
    key = (...args: TArgs) => JSON.stringify(args),
    tags = [],
    ...cacheOptions
  } = options;
  const cache = createPromiseCache(cacheOptions);
  const tagsFor = typeof tags === "function" ? tags : () => tags;

  return Object.assign(
    (...args: TArgs) =>
      cache.get(key(...args), () => fn(...args), tagsFor(...args)),
    {
      invalidate: (...args: TArgs | []) =>
        args.length === 0
          ? cache.clear()
          : cache.delete(key(...(args as TArgs))),
    },
  );
}
