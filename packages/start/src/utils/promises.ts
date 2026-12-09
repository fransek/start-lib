/**
 * Promises tagged with React's thenable status convention.
 *
 * React's `use()` reads `status` / `value` / `reason` off a promise to decide,
 * synchronously, whether it can render or has to suspend. A plain promise has
 * no such fields, so the first time React sees it, it suspends — even if the
 * promise settled long ago — and the fallback arms React's ~300 ms reveal
 * throttle. Tagging the promise early lets an already-settled promise render
 * in the same pass.
 */
export type Tracked<T> = Promise<T> & {
  status?: "pending" | "fulfilled" | "rejected";
  value?: T;
  reason?: unknown;
};

/**
 * Tag a promise in place so its settled state becomes readable synchronously.
 * Call it as close as possible to where the promise is created (or
 * deserialized), and pass the returned object — the same object — onward.
 */
export function track<T>(promise: Promise<T>): Tracked<T> {
  const p = promise as Tracked<T>;
  if (p.status) return p;

  p.status = "pending";
  p.then(
    (value) => {
      p.status = "fulfilled";
      p.value = value;
    },
    (reason) => {
      p.status = "rejected";
      p.reason = reason;
    },
  );
  return p;
}

/** An already-fulfilled tracked promise. */
export function fulfilled<T>(value: T): Tracked<T> {
  return Object.assign(Promise.resolve(value), {
    status: "fulfilled" as const,
    value,
  });
}

/** An already-rejected tracked promise. */
export function rejected<T = never>(reason: unknown): Tracked<T> {
  const p = Promise.reject(reason);
  // Avoid an unhandled rejection before React (or anyone else) reads it.
  p.catch(() => {});
  return Object.assign(p, { status: "rejected" as const, reason });
}

/**
 * Re-wrap a tracked promise, carrying its settled state over synchronously.
 *
 * `source.then(fn)` always returns a new, untagged, pending promise — even if
 * `source` settled long ago. If `source` is already settled, this builds the
 * result up front instead, so React can read it without suspending.
 *
 * Note: returns a new object on every call, so call it once — where the tracked
 * promise is created — rather than during render.
 */
export function mapTracked<T, TReturn>(
  source: Tracked<T>,
  fn: (value: T) => TReturn,
): Tracked<TReturn> {
  if (source.status === "fulfilled") {
    try {
      return fulfilled(fn(source.value as T));
    } catch (error) {
      return rejected<TReturn>(error);
    }
  }
  if (source.status === "rejected") {
    return rejected<TReturn>(source.reason);
  }
  return track(source.then(fn));
}
