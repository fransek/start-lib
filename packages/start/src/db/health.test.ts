import type { Mock } from "vitest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as dbModule from "./db";
import { db } from "./db";
import { healthController } from "./health";

vi.mock("./db", async (importOriginal) => ({
  // `runQuery` decides what a failure looks like, so only the client is faked.
  ...(await importOriginal<typeof dbModule>()),
  db: { execute: vi.fn() },
}));

const execute = db.execute as unknown as Mock<() => Promise<unknown>>;

describe("healthController", () => {
  beforeEach(() => {
    execute.mockReset();
  });

  it("returns 200 when the database answers", async () => {
    execute.mockResolvedValue({ rows: [{ "?column?": 1 }] });

    const res = await healthController.request("/");

    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ status: "ok", database: "ok" });
  });

  it("returns 503 with an error id when the database is unreachable", async () => {
    execute.mockRejectedValue(new Error("connect ECONNREFUSED"));

    const res = await healthController.request("/");

    expect(res.status).toBe(503);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-error-id")).toEqual(expect.any(String));
    expect(await res.json()).toEqual({
      status: "error",
      database: "unreachable",
    });
  });
});
