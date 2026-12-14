import { Hono } from "hono";
import { beforeEach, describe, expect, it } from "vitest";
import z from "zod";
import { AppError } from "../error/error";
import { validatePayload } from "./validation";

const schema = z.object({
  title: z.string().min(1),
  author: z.object({ name: z.string() }),
});

let thrown: unknown;

const app = new Hono()
  .post("/todos", validatePayload("json", schema), (c) =>
    c.json(c.req.valid("json")),
  )
  .get(
    "/todos/:id",
    validatePayload("param", z.object({ id: z.coerce.number() })),
    (c) => c.json(c.req.valid("param")),
  )
  .onError((error, c) => {
    thrown = error;
    return c.body(null, 500);
  });

const post = (body: unknown) =>
  app.request("/todos", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

/** The error the last request threw, typed for convenience. */
const thrownError = () => thrown as AppError;

describe("validatePayload", () => {
  beforeEach(() => {
    thrown = undefined;
  });

  it("passes a valid payload through to the handler", async () => {
    const res = await post({ title: "Buy milk", author: { name: "Ada" } });

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({
      title: "Buy milk",
      author: { name: "Ada" },
    });
    expect(thrown).toBeUndefined();
  });

  it("exposes the parsed — not the raw — value to the handler", async () => {
    const res = await app.request("/todos/42");

    await expect(res.json()).resolves.toEqual({ id: 42 });
  });

  it("throws a VALIDATION error describing what was validated", async () => {
    await post({ title: "", author: { name: "Ada" } });

    expect(thrownError()).toBeInstanceOf(AppError);
    expect(thrownError().type).toBe(AppError.Type.VALIDATION);
    expect(thrownError().message).toBe("Invalid request payload");
    expect(thrownError().description).toBe("Validating request payload");
    expect(thrownError().context).toEqual({ target: "json" });
  });

  it("reports one validation error per issue, with a dotted field path", async () => {
    await post({ title: "", author: {} });

    expect(thrownError().validationErrors).toEqual([
      { path: "title", message: expect.any(String) },
      { path: "author.name", message: expect.any(String) },
    ]);
    expect(thrownError().getValidationErrorByPath("author.name")).toBeTypeOf(
      "string",
    );
  });

  it("labels an issue without a path as `body`", async () => {
    await post("not an object");

    expect(thrownError().validationErrors).toEqual([
      { path: "body", message: expect.any(String) },
    ]);
  });
});
