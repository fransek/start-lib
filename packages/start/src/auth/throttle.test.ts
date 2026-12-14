import { afterEach, describe, expect, it, vi } from "vitest";
import { captureAppError } from "../analytics/utils";

// Loaded per test rather than once: the in-memory window lives in module
// state, and whether Redis is configured is decided at import time.
async function load(redis?: { set: ReturnType<typeof vi.fn> }) {
  vi.resetModules();
  vi.doMock("../redis/redis", () => ({ redis }));
  return import("./throttle");
}

afterEach(() => {
  vi.doUnmock("../redis/redis");
  vi.useRealTimers();
});

describe("allowOncePer", () => {
  it("allows the first call in a window and refuses the rest", async () => {
    vi.useFakeTimers();
    const { allowOncePer } = await load();

    await expect(allowOncePer("a", 60)).resolves.toBe(true);
    await expect(allowOncePer("a", 60)).resolves.toBe(false);

    vi.advanceTimersByTime(59_000);
    await expect(allowOncePer("a", 60)).resolves.toBe(false);

    vi.advanceTimersByTime(1_001);
    await expect(allowOncePer("a", 60)).resolves.toBe(true);
  });

  it("counts each key on its own", async () => {
    const { allowOncePer } = await load();

    await expect(allowOncePer("a", 60)).resolves.toBe(true);
    await expect(allowOncePer("b", 60)).resolves.toBe(true);
    await expect(allowOncePer("a", 60)).resolves.toBe(false);
  });

  it("claims the window in Redis when it is configured", async () => {
    const set = vi.fn().mockResolvedValue("OK");
    const { allowOncePer } = await load({ set });

    await expect(allowOncePer("a", 60)).resolves.toBe(true);
    expect(set).toHaveBeenCalledWith("throttle:a", "", { nx: true, ex: 60 });

    // A key another instance already holds: `SET NX` writes nothing.
    set.mockResolvedValue(null);
    await expect(allowOncePer("a", 60)).resolves.toBe(false);
  });

  it("allows the call and reports when Redis fails", async () => {
    const set = vi.fn().mockRejectedValue(new Error("Upstash is down"));
    const { allowOncePer } = await load({ set });

    await expect(allowOncePer("a", 60)).resolves.toBe(true);
    expect(captureAppError).toHaveBeenCalledWith(
      expect.objectContaining({ description: "Throttling" }),
      undefined,
    );
  });
});
