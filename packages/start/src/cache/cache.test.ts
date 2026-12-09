// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cachePromises,
  clearPromiseCaches,
  createPromiseCache,
  invalidateTags,
} from "./cache";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("createPromiseCache", () => {
  it("returns the same promise for a key until it expires", async () => {
    vi.useFakeTimers();
    const cache = createPromiseCache<number>({ maxAge: 1_000 });
    const create = vi.fn(async () => 1);

    const first = cache.get("a", create);
    await first;
    expect(cache.get("a", create)).toBe(first);
    expect(first.status).toBe("fulfilled");

    vi.advanceTimersByTime(1_000);
    expect(cache.get("a", create)).not.toBe(first);
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("shares a pending promise between callers", () => {
    const cache = createPromiseCache<number>();
    const create = vi.fn(() => new Promise<number>(() => {}));

    expect(cache.get("a", create)).toBe(cache.get("a", create));
    expect(create).toHaveBeenCalledOnce();
  });

  it("drops a rejection so the next get retries", async () => {
    const cache = createPromiseCache<number>();

    await expect(
      cache.get("a", () => Promise.reject(new Error("down"))),
    ).rejects.toThrow("down");

    await expect(cache.get("a", async () => 2)).resolves.toBe(2);
  });

  it("drops a value shouldCache rejects", async () => {
    const cache = createPromiseCache<number>({
      shouldCache: (value) => value > 0,
    });
    const create = vi.fn(async () => 0);

    await cache.get("a", create);
    await cache.get("a", create);
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("keeps a newer entry when an older one it replaced rejects", async () => {
    const cache = createPromiseCache<number>();
    let reject!: (reason: unknown) => void;
    const stale = cache.get(
      "a",
      () => new Promise<number>((_, r) => (reject = r)),
    );

    cache.delete("a");
    const fresh = cache.get("a", async () => 2);
    reject(new Error("late"));
    await expect(stale).rejects.toThrow("late");

    expect(cache.get("a", async () => 3)).toBe(fresh);
  });

  it("drops expired entries when another is added", async () => {
    vi.useFakeTimers();
    const cache = createPromiseCache<number>({ maxAge: 1_000 });
    const stale = cache.get("a", async () => 1);

    vi.advanceTimersByTime(1_000);
    cache.get("b", async () => 2);
    vi.setSystemTime(0);

    expect(cache.get("a", async () => 3)).not.toBe(stale);
  });

  it("does not cache on the server", () => {
    vi.stubGlobal("window", undefined);
    const cache = createPromiseCache<number>();
    const create = vi.fn(async () => 1);

    expect(cache.get("a", create)).not.toBe(cache.get("a", create));
    expect(create).toHaveBeenCalledTimes(2);
  });
});

describe("cachePromises", () => {
  it("caches per argument and invalidates one key or all", async () => {
    const fn = vi.fn(async (id: string) => id.length);
    const cached = cachePromises(fn);

    expect(cached("a")).toBe(cached("a"));
    expect(cached("a")).not.toBe(cached("bb"));

    cached.invalidate("a");
    cached("a");
    cached("bb");
    expect(fn).toHaveBeenCalledTimes(3);

    cached.invalidate();
    cached("bb");
    expect(fn).toHaveBeenCalledTimes(4);
  });
});

describe("clearPromiseCaches", () => {
  it("empties every cache", () => {
    const first = createPromiseCache<number>();
    const second = cachePromises(async (id: string) => id.length);
    const a = first.get("a", async () => 1);
    const b = second("b");

    clearPromiseCaches();

    expect(first.get("a", async () => 1)).not.toBe(a);
    expect(second("b")).not.toBe(b);
  });
});

describe("invalidateTags", () => {
  it("drops the entries sharing a tag, in every cache, and leaves the rest", () => {
    const profiles = createPromiseCache<number>();
    const users = createPromiseCache<number>();
    const ada = profiles.get("ada", async () => 1, ["follows:ada"]);
    const grace = profiles.get("grace", async () => 2, ["follows:grace"]);
    const list = users.get("list", async () => 3, ["follows"]);

    invalidateTags("follows:ada", "follows");

    expect(profiles.get("ada", async () => 1)).not.toBe(ada);
    expect(profiles.get("grace", async () => 2)).toBe(grace);
    expect(users.get("list", async () => 3)).not.toBe(list);
  });
});

describe("cachePromises tags", () => {
  it("tags each entry from the arguments it was loaded with", () => {
    const load = cachePromises(async (id: string) => id.length, {
      tags: (id) => [`user:${id}`],
    });
    const ada = load("ada");
    const grace = load("grace");

    invalidateTags("user:ada");

    expect(load("ada")).not.toBe(ada);
    expect(load("grace")).toBe(grace);
  });
});
