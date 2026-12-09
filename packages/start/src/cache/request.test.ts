import { beforeEach, describe, expect, it, vi } from "vitest";
import { getRequestContext } from "../request/context";
import { fakeRequestContext } from "../request/testing";
import { memoize } from "./request";

vi.mock("../request/context", () => ({ getRequestContext: vi.fn() }));

function startRequest() {
  vi.mocked(getRequestContext).mockReturnValue(fakeRequestContext());
}

beforeEach(startRequest);

describe("memoize", () => {
  it("shares one call per arguments within a request", async () => {
    const fn = vi.fn(async (id: string) => id);
    const memoized = memoize(fn);

    const first = memoized("a");
    expect(memoized("a")).toBe(first);
    await expect(first).resolves.toBe("a");
    await memoized("b");

    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("keeps functions apart even when they share a name", async () => {
    const one = memoize(async function load() {
      return 1;
    });
    const two = memoize(async function load() {
      return 2;
    });

    expect(await one()).toBe(1);
    expect(await two()).toBe(2);
  });

  it("calls again in the next request", async () => {
    const fn = vi.fn(async () => 1);
    const memoized = memoize(fn);

    await memoized();
    startRequest();
    await memoized();

    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("drops a rejection so the next caller retries", async () => {
    const fn = vi
      .fn<() => Promise<number>>()
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValueOnce(1);
    const memoized = memoize(fn);

    await expect(memoized()).rejects.toThrow("boom");
    await expect(memoized()).resolves.toBe(1);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("calls every time outside a request", async () => {
    vi.mocked(getRequestContext).mockReturnValue(undefined);
    const fn = vi.fn(async () => 1);
    const memoized = memoize(fn);

    await memoized();
    await memoized();

    expect(fn).toHaveBeenCalledTimes(2);
  });
});
