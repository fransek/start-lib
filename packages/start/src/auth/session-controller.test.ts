import { Result } from "evercatch";
import { Hono } from "hono";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "../error/error";
import { errorHandler } from "../error/handlers";
import { getUser } from "./session";
import { sessionController } from "./session-controller";

vi.mock("./session", () => ({ getUser: vi.fn() }));

const app = new Hono()
  .route("/session", sessionController)
  .onError(errorHandler);

const user = { id: "user-1", name: "Ada", email: "ada@example.com" };

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /session", () => {
  it("answers with the signed-in user", async () => {
    vi.mocked(getUser).mockResolvedValue(Result.ok(user));

    const res = await app.request("/session");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ user, dates: [] });
  });

  it("names the user's date fields, for the browser to revive", async () => {
    const banExpires = new Date("2027-01-01T00:00:00.000Z");
    vi.mocked(getUser).mockResolvedValue(Result.ok({ ...user, banExpires }));

    const res = await app.request("/session");

    expect(await res.json()).toEqual({
      user: { ...user, banExpires: banExpires.toISOString() },
      dates: ["banExpires"],
    });
  });

  it("answers a signed-out visitor with null", async () => {
    vi.mocked(getUser).mockResolvedValue(Result.ok(null));

    expect(await (await app.request("/session")).json()).toBeNull();
  });

  // A failure here would put an error page in place of every page.
  it("answers a failed lookup as signed-out", async () => {
    vi.mocked(getUser).mockResolvedValue(
      Result.err(new AppError("Store down", AppError.Type.TECHNICAL)),
    );

    const res = await app.request("/session");

    expect(res.status).toBe(200);
    expect(await res.json()).toBeNull();
  });
});
