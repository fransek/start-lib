// @vitest-environment happy-dom
import { useRouter } from "@tanstack/react-router";
import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearPromiseCaches } from "../cache/cache";
import { forgetSession } from "./loader";
import { useReloadSession } from "./use-reload-session";

vi.mock("@tanstack/react-router", () => ({ useRouter: vi.fn() }));
vi.mock("../cache/cache", () => ({ clearPromiseCaches: vi.fn() }));
vi.mock("./loader", () => ({ forgetSession: vi.fn() }));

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
  vi.mocked(forgetSession).mockImplementation(
    () => void calls.push("forgetSession"),
  );
  vi.mocked(useRouter).mockReturnValue(
    router as unknown as ReturnType<typeof useRouter>,
  );
});

describe("useReloadSession", () => {
  it("empties both caches before reloading the session", async () => {
    const { result } = renderHook(() => useReloadSession());

    await result.current();

    expect(calls).toEqual([
      "clearPromiseCaches",
      "forgetSession",
      "clearCache",
      "invalidate",
    ]);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it("navigates after emptying the caches and before reloading", async () => {
    const { result } = renderHook(() => useReloadSession());
    const location = { to: "/$locale", params: { locale: "en" } } as const;

    await result.current(location);

    expect(calls).toEqual([
      "clearPromiseCaches",
      "forgetSession",
      "clearCache",
      "navigate",
      "invalidate",
    ]);
    expect(router.navigate).toHaveBeenCalledWith(location);
  });
});
