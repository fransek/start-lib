import { Result } from "evercatch";
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { captureAppError } from "../analytics/utils";
import { translations } from "../app/translations";
import { AppError } from "../error/error";
import type {
  ApiResponse,
  AppErrorOptions,
  ErrorResponse,
  ErrorType,
} from "../error/types";
import { DEFAULT_LOCALE } from "../i18n/config";
import {
  invokeRPC,
  mapErrorTypeToStatus,
  mapStatusToErrorType,
} from "./communication";
import { emptyResponse, jsonResponse, textResponse } from "./response";

/**
 * Reading a response that has already arrived. `invokeRPC` is the only way in:
 * the steps it is made of are private to the module, and awaiting a resolved
 * promise adds nothing to what they do.
 */
const read = (res: ApiResponse, errorOptions?: AppErrorOptions) =>
  invokeRPC(Promise.resolve(res), errorOptions);

/** A response shaped like one the RPC client would hand to `invokeRPC`. */
const apiResponse = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  }) as unknown as ApiResponse;

/** A bodyless response, as `emptyResponse` produces. */
const contentlessResponse = (status: number) =>
  new Response(null, { status }) as unknown as ApiResponse;

/** A response whose body is not the JSON its content type claims. */
const malformedResponse = (status: number) =>
  new Response("<html>Gateway timeout</html>", {
    status,
    headers: { "content-type": "application/json" },
  }) as unknown as ApiResponse;

describe("mapErrorTypeToStatus", () => {
  it("maps each error type to its status code", () => {
    expect(mapErrorTypeToStatus(AppError.Type.VALIDATION)).toBe(400);
    expect(mapErrorTypeToStatus(AppError.Type.AUTH)).toBe(401);
    expect(mapErrorTypeToStatus(AppError.Type.NOT_FOUND)).toBe(404);
    expect(mapErrorTypeToStatus(AppError.Type.CONFLICT)).toBe(409);
    expect(mapErrorTypeToStatus(AppError.Type.UNPROCESSABLE_ENTITY)).toBe(422);
    expect(mapErrorTypeToStatus(AppError.Type.DATABASE)).toBe(500);
    expect(mapErrorTypeToStatus(AppError.Type.EXTERNAL)).toBe(502);
    expect(mapErrorTypeToStatus(AppError.Type.UNAVAILABLE)).toBe(503);
    expect(mapErrorTypeToStatus(AppError.Type.TIMEOUT)).toBe(504);
  });

  it("falls back to 500 for a type it does not know", () => {
    expect(mapErrorTypeToStatus("TEAPOT" as ErrorType)).toBe(500);
  });
});

describe("mapStatusToErrorType", () => {
  it("maps a status code back to its error type", () => {
    expect(mapStatusToErrorType(401)).toBe(AppError.Type.AUTH);
    expect(mapStatusToErrorType(403)).toBe(AppError.Type.FORBIDDEN);
    expect(mapStatusToErrorType(404)).toBe(AppError.Type.NOT_FOUND);
    expect(mapStatusToErrorType(409)).toBe(AppError.Type.CONFLICT);
    expect(mapStatusToErrorType(502)).toBe(AppError.Type.EXTERNAL);
  });

  it("picks the first declared type when several share a status", () => {
    expect(mapStatusToErrorType(400)).toBe(AppError.Type.VALIDATION);
    expect(mapStatusToErrorType(500)).toBe(AppError.Type.SERVICE);
    expect(mapStatusToErrorType(503)).toBe(AppError.Type.UNAVAILABLE);
  });

  it("falls back to UNKNOWN for a status the app does not produce", () => {
    expect(mapStatusToErrorType(418)).toBe(AppError.Type.UNKNOWN);
  });
});

describe("jsonResponse", () => {
  const app = new Hono()
    .get("/todos", (c) => jsonResponse(c, Result.ok({ todos: [] })))
    .post("/todos", (c) => jsonResponse(c, Result.ok({ id: 1 }), 201))
    .get("/missing", (c) =>
      jsonResponse(
        c,
        Result.err(
          new AppError("No todo with id 7", AppError.Type.NOT_FOUND, {
            displayMessage: "Resource not found",
            context: { id: 7 },
            id: "error-id",
          }),
        ),
      ),
    );

  it("serializes a success as its data with status 200", async () => {
    const res = await app.request("/todos");

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({ todos: [] });
  });

  it("uses the success status code it is given", async () => {
    const res = await app.request("/todos", { method: "POST" });

    expect(res.status).toBe(201);
    await expect(res.json()).resolves.toEqual({ id: 1 });
  });

  it("serializes a failure as the error’s public view with its status", async () => {
    const res = await app.request("/missing");

    expect(res.status).toBe(404);
    await expect(res.json()).resolves.toEqual({
      message: "Resource not found",
      type: AppError.Type.NOT_FOUND,
      id: "error-id",
    });
  });
});

describe("emptyResponse", () => {
  const app = new Hono()
    .delete("/todos/:id", (c) => emptyResponse(c, Result.ok()))
    .delete("/gone/:id", (c) =>
      emptyResponse(
        c,
        Result.err(
          new AppError("No todo with id 7", AppError.Type.NOT_FOUND, {
            displayMessage: "Resource not found",
            id: "error-id",
          }),
        ),
      ),
    );

  it("serializes a success as a bodyless 204", async () => {
    const res = await app.request("/todos/7", { method: "DELETE" });

    expect(res.status).toBe(204);
    expect(await res.text()).toBe("");
  });

  it("serializes a failure exactly as `jsonResponse` does", async () => {
    const res = await app.request("/gone/7", { method: "DELETE" });

    expect(res.status).toBe(404);
    expect(res.headers.get("x-error-id")).toBe("error-id");
    await expect(res.json()).resolves.toEqual({
      message: "Resource not found",
      type: AppError.Type.NOT_FOUND,
      id: "error-id",
    });
  });
});

describe("textResponse", () => {
  const app = new Hono()
    .get("/greeting", (c) => textResponse(c, Result.ok("Hello, world!")))
    .get("/created", (c) => textResponse(c, Result.ok("Made it"), 201))
    .get("/missing", (c) =>
      textResponse(
        c,
        Result.err(
          new AppError("No greeting", AppError.Type.NOT_FOUND, {
            displayMessage: "Resource not found",
            id: "error-id",
          }),
        ),
      ),
    );

  it("round-trips a success through `invokeRPC`", async () => {
    const res = await app.request("/greeting");

    const [error, data] = await read(res as unknown as ApiResponse);

    expect(error).toBeNull();
    expect(data).toBe("Hello, world!");
  });

  it("round-trips a success sent with an explicit status code", async () => {
    const res = await app.request("/created");

    expect(res.status).toBe(201);
    const [error, data] = await read(res as unknown as ApiResponse);

    expect(error).toBeNull();
    expect(data).toBe("Made it");
  });

  it("serializes a failure as JSON, exactly as `jsonResponse` does", async () => {
    const res = await app.request("/missing");

    expect(res.status).toBe(404);
    expect(res.headers.get("x-error-id")).toBe("error-id");

    const [error] = await read(res as unknown as ApiResponse);

    expect(error?.type).toBe(AppError.Type.NOT_FOUND);
    expect(error?.displayMessage).toBe("Resource not found");
  });
});

describe("reading a response", () => {
  it("resolves a successful response to its parsed body", async () => {
    const [error, data] = await read(apiResponse({ todos: [{ id: 1 }] }, 200));

    expect(error).toBeNull();
    expect(data).toEqual({ todos: [{ id: 1 }] });
  });

  it("rebuilds the error a failed response reports", async () => {
    const body: ErrorResponse = {
      message: "Resource not found",
      type: AppError.Type.NOT_FOUND,
      validationErrors: [{ path: "id", message: "Unknown id" }],
      id: "server-id",
    };

    const [error, data] = await read(apiResponse(body, 404), {
      description: "Deleting a todo",
    });

    expect(data).toBeNull();
    expect(error).toBeInstanceOf(AppError);
    expect(error?.type).toBe(AppError.Type.NOT_FOUND);
    expect(error?.displayMessage).toBe("Resource not found");
    expect(error?.validationErrors).toEqual(body.validationErrors);
    expect(error?.id).toBe("server-id");
    expect(error?.message).toBe("Status 404");
    expect(error?.description).toBe("Deleting a todo");
    expect(captureAppError).not.toHaveBeenCalled();
  });

  it.each([204, 205])(
    "resolves a contentless %i to null without parsing a body",
    async (status) => {
      const [error, data] = await read(contentlessResponse(status));

      expect(error).toBeNull();
      expect(data).toBeNull();
    },
  );

  it("reports an unparsable success body as a CLIENT error", async () => {
    const [error] = await read(malformedResponse(200));

    expect(error?.type).toBe(AppError.Type.CLIENT);
    expect(error?.description).toBe("Parsing response body");
  });

  it.each([
    "application/json",
    "application/json; charset=utf-8",
    "APPLICATION/JSON",
  ])(
    "reads a JSON body whatever parameters %s carries",
    async (contentType) => {
      const res = new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": contentType },
      }) as unknown as ApiResponse;

      const [error, data] = await read(res);

      expect(error).toBeNull();
      expect(data).toEqual({ ok: true });
    },
  );

  it.each(["text/plain;charset=UTF-8", "text/plain; charset=UTF-8"])(
    "reads a text body whatever parameters %s carries",
    async (contentType) => {
      const res = new Response("Hello, world!", {
        status: 200,
        headers: { "content-type": contentType },
      }) as unknown as ApiResponse;

      const [error, data] = await read(res);

      expect(error).toBeNull();
      expect(data).toBe("Hello, world!");
    },
  );

  it("reports a media type it cannot read as a CLIENT error", async () => {
    const res = new Response("<html></html>", {
      status: 200,
      headers: { "content-type": "text/html; charset=utf-8" },
    }) as unknown as ApiResponse;

    const [error] = await read(res);

    expect(error?.type).toBe(AppError.Type.CLIENT);
    expect(error?.message).toBe("Unsupported content type: text/html");
  });

  it("reports a contentful success with no media type as a CLIENT error", async () => {
    const res = new Response("whatever", {
      status: 200,
      headers: { "content-type": "" },
    }) as unknown as ApiResponse;

    const [error] = await read(res);

    expect(error?.type).toBe(AppError.Type.CLIENT);
    expect(error?.message).toBe("Unsupported content type: none");
  });

  it("types an error body that is not JSON from its status, and reports it", async () => {
    const res = new Response("An error occurred with your deployment", {
      status: 504,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "x-vercel-error": "FUNCTION_INVOCATION_TIMEOUT",
      },
    }) as unknown as ApiResponse;

    const [error] = await read(res, {
      context: { route: "/api/feed" },
    });

    expect(error?.type).toBe(AppError.Type.TIMEOUT);
    expect(error?.message).toBe("Status 504");
    expect(error?.description).toBe("Processing error response");
    expect(error?.context).toEqual({
      route: "/api/feed",
      status: 504,
      vercelError: "FUNCTION_INVOCATION_TIMEOUT",
    });
    expect(captureAppError).toHaveBeenCalledWith(error, undefined);
  });

  it.each([
    [502, AppError.Type.EXTERNAL],
    [504, AppError.Type.TIMEOUT],
    [418, AppError.Type.UNKNOWN],
  ])(
    "types a %i whose JSON body will not parse as %s",
    async (status, type) => {
      const [error] = await read(malformedResponse(status));

      expect(error?.type).toBe(type);
      expect(captureAppError).toHaveBeenCalledWith(error, undefined);
    },
  );

  it("types a JSON error body that is not an ErrorResponse from its status", async () => {
    const [error] = await read(
      apiResponse({ error: { code: "500", message: "A server error" } }, 500),
    );

    expect(error?.type).toBe(AppError.Type.SERVICE);
    expect(error?.displayMessage).toBe(
      translations[DEFAULT_LOCALE].errors.default,
    );
    expect(captureAppError).toHaveBeenCalledWith(error, undefined);
  });

  it("does not trust an error body whose type the app does not have", async () => {
    const [error] = await read(
      apiResponse({ type: "TEAPOT", message: "Short and stout", id: "x" }, 403),
    );

    expect(error?.type).toBe(AppError.Type.FORBIDDEN);
    expect(error?.displayMessage).toBe(
      translations[DEFAULT_LOCALE].errors.FORBIDDEN,
    );
  });

  it.each([
    ["has no id", { id: undefined }],
    [
      "has a validation error without a path",
      { validationErrors: [{ message: "Required" }] },
    ],
    [
      "has validation errors that are not a list",
      { validationErrors: { title: "Required" } },
    ],
    ["has a requestId that is not a string", { requestId: 42 }],
  ])("types an error body that %s from its status", async (_, override) => {
    const body = {
      message: "Invalid input",
      type: AppError.Type.VALIDATION,
      id: "server-id",
      ...override,
    };

    const [error] = await read(apiResponse(body, 404));

    expect(error?.type).toBe(AppError.Type.NOT_FOUND);
    expect(error?.id).not.toBe("server-id");
    expect(captureAppError).toHaveBeenCalledWith(error, undefined);
  });
});

describe("invokeRPC", () => {
  it("processes the response of a request that completed", async () => {
    const [error, data] = await invokeRPC(
      Promise.resolve(apiResponse({ ok: true }, 200)),
    );

    expect(error).toBeNull();
    expect(data).toEqual({ ok: true });
  });

  it("reports a request that never completed as a NETWORK error", async () => {
    const [error, data] = await invokeRPC(
      Promise.reject(new Error("Failed to fetch")),
      { context: { route: "/api/todo" } },
    );

    expect(data).toBeNull();
    expect(error?.type).toBe(AppError.Type.NETWORK);
    expect(error?.message).toBe("Failed to fetch");
    expect(error?.description).toBe("Processing request");
    expect(error?.context).toEqual({ route: "/api/todo" });
  });
});
