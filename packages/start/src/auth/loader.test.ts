// @vitest-environment happy-dom
import { Result } from "evercatch";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { invokeRPC } from "../api/communication";
import { clearPromiseCaches } from "../cache/cache";
import { AppError } from "../error/error";
import { getSession } from "./loader";

vi.mock("../api/communication", () => ({ invokeRPC: vi.fn() }));
vi.mock("../api/rpc", () => ({
  createRpcClient: () => ({ api: { session: { $get: vi.fn() } } }),
}));

const user = { id: "user-1", name: "Ada", email: "ada@example.com" };

beforeEach(() => {
  vi.clearAllMocks();
  clearPromiseCaches();
});

describe("getSession", () => {
  it("asks the server once for calls close together", async () => {
    vi.mocked(invokeRPC).mockResolvedValue(Result.ok(user));

    expect(await getSession()).toEqual(user);
    expect(await getSession()).toEqual(user);
    expect(invokeRPC).toHaveBeenCalledTimes(1);
  });

  it("asks again once the session has changed", async () => {
    vi.mocked(invokeRPC).mockResolvedValueOnce(Result.ok(user));
    await getSession();

    clearPromiseCaches();
    vi.mocked(invokeRPC).mockResolvedValueOnce(Result.ok(null));

    expect(await getSession()).toBeNull();
    expect(invokeRPC).toHaveBeenCalledTimes(2);
  });

  it("does not keep a failure as signed-out", async () => {
    vi.mocked(invokeRPC).mockResolvedValueOnce(
      Result.err(new AppError("Down", AppError.Type.TECHNICAL)),
    );
    expect(await getSession()).toBeNull();

    vi.mocked(invokeRPC).mockResolvedValueOnce(Result.ok(user));
    expect(await getSession()).toEqual(user);
  });
});
