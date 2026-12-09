import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { csrf } from "hono/csrf";
import { validator } from "hono/validator";
import { describe, expect, it, vi } from "vitest";
import { ERROR_ID_HEADER } from "../analytics/middleware";
import { captureAppError } from "../analytics/utils";
import { translations } from "../app/translations";
import { DEFAULT_LOCALE } from "../i18n/config";
import { AppError } from "./error";
import {
  errorHandler,
  notFoundHandler,
  payloadTooLargeHandler,
} from "./handlers";
import type { ErrorResponse } from "./types";

/** The `AppError` the handler built, as it was reported to analytics. */
const reported = () => vi.mocked(captureAppError).mock.lastCall?.[0];

const app = new Hono()
  .onError(errorHandler)
  .notFound(notFoundHandler)
  .use(csrf())
  .use(bodyLimit({ maxSize: 32, onError: payloadTooLargeHandler }))
  .post(
    "/posts",
    validator("json", (value) => value),
    (c) => c.json(c.req.valid("json")),
  )
  .get("/throw", () => {
    throw new Error("Cannot read properties of undefined (reading 'id')");
  })
  .get("/app-error", () => {
    throw new AppError("Post 7 not found", AppError.Type.NOT_FOUND, {
      id: "inner-id",
    });
  });

const json = (body: string, headers: Record<string, string> = {}) => ({
  method: "POST",
  body,
  headers: { "content-type": "application/json", ...headers },
});

/**
 * The `AppError` the handler built, as it was logged at its severity's level.
 * Every type here is the caller's doing, so it is logged but not captured.
 */
const logged = () => {
  const line = vi.mocked(console.warn).mock.lastCall?.[0] as string | undefined;
  return line
    ? (JSON.parse(line) as {
        message: string;
        error: { id: string; severity: string };
      })
    : undefined;
};

describe("errorHandler", () => {
  it("serves malformed JSON as a VALIDATION error at the type's severity", async () => {
    const res = await app.request("/posts", json("{not json"));
    const body: ErrorResponse = await res.json();

    expect(res.status).toBe(400);
    expect(body.type).toBe(AppError.Type.VALIDATION);
    expect(logged()?.error.severity).toBe(AppError.Severity.WARNING);
    expect(res.headers.get(ERROR_ID_HEADER)).toBe(body.id);
  });

  it("serves a cross-site form post as FORBIDDEN at the type's severity", async () => {
    const res = await app.request("/posts", {
      method: "POST",
      body: "content=hi",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        origin: "https://evil.example",
      },
    });
    const body: ErrorResponse = await res.json();

    expect(res.status).toBe(403);
    expect(body.type).toBe(AppError.Type.FORBIDDEN);
    expect(body.message).toBe(translations[DEFAULT_LOCALE].errors.FORBIDDEN);
    expect(logged()?.message).toBe(AppError.Type.FORBIDDEN);
    expect(logged()?.error.severity).toBe(AppError.Severity.WARNING);
    expect(captureAppError).not.toHaveBeenCalled();
  });

  it("serves an unexpected throw as a CRITICAL SERVICE error without its message", async () => {
    const res = await app.request("/throw");
    const body: ErrorResponse = await res.json();

    expect(res.status).toBe(500);
    expect(body.type).toBe(AppError.Type.SERVICE);
    expect(body.message).toBe(translations[DEFAULT_LOCALE].errors.default);
    expect(reported()?.severity).toBe(AppError.Severity.CRITICAL);
    expect(reported()?.context).toEqual({ method: "GET", path: "/throw" });
  });

  it("serves a thrown AppError as itself, logged once", async () => {
    const res = await app.request("/app-error");
    const body: ErrorResponse = await res.json();

    expect(res.status).toBe(404);
    expect(body.type).toBe(AppError.Type.NOT_FOUND);
    expect(body.id).toBe("inner-id");
    expect(res.headers.get(ERROR_ID_HEADER)).toBe("inner-id");
    expect(vi.mocked(console.warn)).toHaveBeenCalledOnce();
  });
});

describe("notFoundHandler", () => {
  it("serves an unknown route as NOT_FOUND without reporting it", async () => {
    const res = await app.request("/nowhere");
    const body: ErrorResponse = await res.json();

    expect(res.status).toBe(404);
    expect(body.type).toBe(AppError.Type.NOT_FOUND);
    expect(res.headers.get(ERROR_ID_HEADER)).toBe(body.id);
    expect(captureAppError).not.toHaveBeenCalled();
  });
});

describe("payloadTooLargeHandler", () => {
  it("serves a body over the limit as PAYLOAD_TOO_LARGE", async () => {
    const res = await app.request(
      "/posts",
      json(JSON.stringify({ content: "x".repeat(64) })),
    );
    const body: ErrorResponse = await res.json();

    expect(res.status).toBe(413);
    expect(body.type).toBe(AppError.Type.PAYLOAD_TOO_LARGE);
    expect(logged()?.error.severity).toBe(AppError.Severity.WARNING);
  });
});
