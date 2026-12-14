// @vitest-environment happy-dom
import { useRouter } from "@tanstack/react-router";
import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearPromiseCaches } from "../cache/cache";
import { shouldReloadSession } from "./session-changed";
import { useReloadSession } from "./use-reload-session";

vi.mock("@tanstack/react-router", () => ({ useRouter: vi.fn() }));
vi.mock("../cache/cache", () => ({ clearPromiseCaches: vi.fn() }));

const calls: string[] = [];
const router = {
  clearCache: vi.fn(() => void calls.push("clearCache")),
  navigate: vi.fn(async () => void calls.push("navigate")),
  invalidate: vi.fn(async () => void calls.push("invalidate")),
};

beforeEach(() => {
  calls.length = 0;
  vi.clearAllMocks();
  vi.mocked(clearPromiseCaches).mockImplementation(
    () => void calls.push("clearPromiseCaches"),
  );
  vi.mocked(useRouter).mockReturnValue(
    router as unknown as ReturnType<typeof useRouter>,
  );
});

describe("useReloadSession", () => {
  it("empties both caches before reloading the session", async () => {
    const { result } = renderHook(() => useReloadSession());

    await result.current();

    expect(calls).toEqual(["clearPromiseCaches", "clearCache", "invalidate"]);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it("navigates after emptying the caches and before reloading", async () => {
    const { result } = renderHook(() => useReloadSession());
    const location = { to: "/$locale", params: { locale: "en" } } as const;

    await result.current(location);

    expect(calls).toEqual([
      "clearPromiseCaches",
      "clearCache",
      "navigate",
      "invalidate",
    ]);
    expect(router.navigate).toHaveBeenCalledWith(location);
  });

  it("has the root reload the session during the navigation only", async () => {
    const duringNavigation: boolean[] = [];
    router.navigate.mockImplementationOnce(async () => {
      duringNavigation.push(shouldReloadSession());
    });
    const { result } = renderHook(() => useReloadSession());

    await result.current({ to: "/$locale", params: { locale: "en" } });

    expect(duringNavigation).toEqual([true]);
    expect(shouldReloadSession()).toBe(false);
  });

  it("stops asking for the reload when the navigation fails", async () => {
    router.navigate.mockRejectedValueOnce(new Error("Aborted"));
    const { result } = renderHook(() => useReloadSession());

    await expect(
      result.current({ to: "/$locale", params: { locale: "en" } }),
    ).rejects.toThrow("Aborted");
    expect(shouldReloadSession()).toBe(false);
  });
});
