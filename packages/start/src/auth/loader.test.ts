// @vitest-environment happy-dom
import { Result } from "evercatch";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resultOf } from "../api/communication";
import { clearPromiseCaches } from "../cache/cache";
import { AppError } from "../error/error";
import { forgetSession, getSession, navigationSession } from "./loader";

vi.mock("../api/communication", () => ({ resultOf: vi.fn() }));
vi.mock("../api/rpc", () => ({
  createRpcClient: () => ({ api: { session: { $get: vi.fn() } } }),
}));

const user = { id: "user-1", name: "Ada", email: "ada@example.com" };

const other = { id: "user-2", name: "Grace", email: "grace@example.com" };

/** A user as `/api/session` sends them. */
const sent = (as: typeof user) => ({ user: as, dates: [] });

function hydrate(context: object | undefined) {
  (globalThis as { __TSR_ROUTER__?: unknown }).__TSR_ROUTER__ = context && {
    state: { matches: [{ context }] },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
  clearPromiseCaches();
  forgetSession();
  hydrate(undefined);
});

describe("getSession", () => {
  it("answers with the user's dates as dates", async () => {
    vi.mocked(resultOf).mockResolvedValue(
      Result.ok({
        user: { ...user, banExpires: "2027-01-01T00:00:00.000Z" },
        dates: ["banExpires"],
      }),
    );

    expect(await getSession()).toEqual({
      ...user,
      banExpires: new Date("2027-01-01T00:00:00.000Z"),
    });
  });

  it("asks the server once for calls close together", async () => {
    vi.mocked(resultOf).mockResolvedValue(Result.ok(sent(user)));

    expect(await getSession()).toEqual(user);
    expect(await getSession()).toEqual(user);
    expect(resultOf).toHaveBeenCalledTimes(1);
  });

  it("asks again once the session has changed", async () => {
    vi.mocked(resultOf).mockResolvedValueOnce(Result.ok(sent(user)));
    await getSession();

    clearPromiseCaches();
    vi.mocked(resultOf).mockResolvedValueOnce(Result.ok(null));

    expect(await getSession()).toBeNull();
    expect(resultOf).toHaveBeenCalledTimes(2);
  });

  it("does not keep a failure as signed-out", async () => {
    vi.mocked(resultOf).mockResolvedValueOnce(
      Result.err(new AppError("Down", AppError.Type.TECHNICAL)),
    );
    expect(await getSession()).toBeNull();

    vi.mocked(resultOf).mockResolvedValueOnce(Result.ok(sent(user)));
    expect(await getSession()).toEqual(user);
  });
});

describe("navigationSession", () => {
  it("answers with the session the server rendered, without asking", async () => {
    // A fresh copy, since `beforeEach` has the shared one forget the render.
    vi.resetModules();
    const fresh = await import("./loader");
    const { resultOf: freshResultOf } = await import("../api/communication");
    hydrate({ session: user });

    expect(fresh.navigationSession()).toEqual(user);
    expect(freshResultOf).not.toHaveBeenCalled();
  });

  it("answers with the last session it asked for, asking again once stale", async () => {
    vi.useFakeTimers();
    vi.mocked(resultOf).mockResolvedValueOnce(Result.ok(sent(user)));
    expect(await navigationSession()).toEqual(user);

    vi.advanceTimersByTime(61 * 1000);
    let answer: (value: unknown) => void = () => {};
    vi.mocked(resultOf).mockReturnValueOnce(
      new Promise((resolve) => (answer = resolve)) as never,
    );

    expect(navigationSession()).toEqual(user);
    expect(resultOf).toHaveBeenCalledTimes(2);

    answer(Result.ok(sent(other)));
    await vi.runAllTimersAsync();
    expect(navigationSession()).toEqual(other);
  });

  it("waits for the server once the session is forgotten", async () => {
    hydrate({ session: user });
    vi.mocked(resultOf).mockResolvedValueOnce(Result.ok(null));

    const answer = navigationSession();

    expect(answer).toBeInstanceOf(Promise);
    expect(await answer).toBeNull();
  });

  it("does not keep an answer to a request sent before the change", async () => {
    let answer: (value: unknown) => void = () => {};
    vi.mocked(resultOf).mockReturnValueOnce(
      new Promise((resolve) => (answer = resolve)) as never,
    );
    const before = getSession();
    forgetSession();
    answer(Result.ok(sent(user)));
    await before;

    vi.mocked(resultOf).mockResolvedValueOnce(Result.ok(null));
    expect(await navigationSession()).toBeNull();
  });
});
