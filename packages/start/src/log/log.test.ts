import { beforeEach, describe, expect, it, vi } from "vitest";
import { getRequestContext } from "../request/context";
import { fakeRequestContext } from "../request/testing";
import { log } from "./log";

vi.mock("../request/context", () => ({ getRequestContext: vi.fn() }));

function lastLine(method: "info" | "warn" | "error") {
  const calls = vi.mocked(console[method]).mock.calls;
  return JSON.parse(calls[calls.length - 1][0] as string) as unknown;
}

beforeEach(() => {
  vi.mocked(getRequestContext).mockReturnValue(undefined);
});

describe("log", () => {
  it.each(["info", "warn", "error"] as const)(
    "writes %s entries as one JSON line with that console method",
    (level) => {
      log[level]("Something happened", { count: 2 });

      expect(lastLine(level)).toEqual({
        level,
        message: "Something happened",
        count: 2,
      });
    },
  );

  it("adds the request's ids when there is a request", () => {
    vi.mocked(getRequestContext).mockReturnValue(
      fakeRequestContext({
        requestId: "request-id",
        vercelId: "arn1::abcde-1234",
      }),
    );

    log.info("Inside a request");

    expect(lastLine("info")).toEqual({
      level: "info",
      message: "Inside a request",
      requestId: "request-id",
      vercelId: "arn1::abcde-1234",
    });
  });

  it("writes an error's name, message, stack and cause", () => {
    const cause = new Error("Underlying");
    const error = new TypeError("Outer", { cause });

    log.error("Failed", { error });

    expect(lastLine("error")).toEqual({
      level: "error",
      message: "Failed",
      error: {
        name: "TypeError",
        message: "Outer",
        stack: error.stack,
        cause: { name: "Error", message: "Underlying", stack: cause.stack },
      },
    });
  });

  it("writes a bigint as a string", () => {
    log.info("Counted", { total: 12n });

    expect(lastLine("info")).toMatchObject({ total: "12" });
  });

  it("drops fields it cannot serialize rather than throwing", () => {
    const context: Record<string, unknown> = {};
    context.self = context;

    expect(() => log.error("Circular", { context })).not.toThrow();
    expect(lastLine("error")).toEqual({
      level: "error",
      message: "Circular",
      logError: "Fields could not be serialized",
    });
  });
});
