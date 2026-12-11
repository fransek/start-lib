import { AppError } from "@fransek/start/error";
import { errorHandler } from "@fransek/start/error/handlers";
import { Result } from "evercatch";
import { Hono } from "hono";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { todosController } from "./controller";
import { MAX_TODO_LENGTH } from "./schemas";
import service from "./service";

vi.mock("./service", () => ({
  default: {
    getTodos: vi.fn(),
    createTodo: vi.fn(),
    updateTodo: vi.fn(),
    deleteTodo: vi.fn(),
  },
}));

const todo = { id: 1, title: "Hello", completed: false };

const app = new Hono().route("/todos", todosController).onError(errorHandler);

const send = (method: string, path: string, body?: unknown) =>
  app.request(path, {
    method,
    ...(body !== undefined && {
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  });

const write = (body: unknown) => send("POST", "/todos", body);
const update = (id: string, body: unknown) =>
  send("PATCH", `/todos/${id}`, body);
const remove = (id: string) => send("DELETE", `/todos/${id}`);

const signedOut = () =>
  Result.err(new AppError("No session", AppError.Type.AUTH));

const notFound = () =>
  Result.err(new AppError("Todo not found", AppError.Type.NOT_FOUND));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(service.getTodos).mockResolvedValue(Result.ok([todo]));
  vi.mocked(service.createTodo).mockResolvedValue(Result.ok(todo));
  vi.mocked(service.updateTodo).mockResolvedValue(
    Result.ok({ ...todo, completed: true }),
  );
  vi.mocked(service.deleteTodo).mockResolvedValue(Result.ok(null));
});

describe("GET /todos", () => {
  it("answers with the service's todos", async () => {
    const res = await send("GET", "/todos");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([todo]);
  });

  it("answers a failed session lookup with its error", async () => {
    vi.mocked(service.getTodos).mockResolvedValue(
      Result.err(new AppError("Store down", AppError.Type.TECHNICAL)),
    );

    expect((await send("GET", "/todos")).status).toBe(500);
  });
});

describe("POST /todos", () => {
  it("hands the service the trimmed title", async () => {
    const res = await write({ title: "  Hello  " });

    expect(res.status).toBe(201);
    expect(service.createTodo).toHaveBeenCalledWith("Hello");
  });

  it("passes no owner from the payload on", async () => {
    await write({ title: "Hello", userId: "someone-else" });

    expect(service.createTodo).toHaveBeenCalledWith("Hello");
  });

  it("answers a signed-out caller with 401", async () => {
    vi.mocked(service.createTodo).mockResolvedValue(signedOut());

    expect((await write({ title: "Hello" })).status).toBe(401);
  });

  it.each([
    ["empty", ""],
    ["blank", "   "],
    ["too long", "x".repeat(MAX_TODO_LENGTH + 1)],
  ])("refuses a todo that is %s", async (_name, title) => {
    const res = await write({ title });

    expect(res.status).toBe(400);
    expect(service.createTodo).not.toHaveBeenCalled();
  });
});

describe("PATCH /todos/:id", () => {
  it("hands the service the id and the flag", async () => {
    const res = await update("7", { completed: true });

    expect(res.status).toBe(200);
    expect(service.updateTodo).toHaveBeenCalledWith(7, true);
  });

  it("answers a signed-out caller with 401", async () => {
    vi.mocked(service.updateTodo).mockResolvedValue(signedOut());

    expect((await update("7", { completed: true })).status).toBe(401);
  });

  it("answers a missing todo with 404", async () => {
    vi.mocked(service.updateTodo).mockResolvedValue(notFound());

    expect((await update("7", { completed: true })).status).toBe(404);
  });

  it.each([
    ["no flag", {}],
    ["a string flag", { completed: "true" }],
  ])("refuses a payload with %s", async (_name, body) => {
    const res = await update("7", body);

    expect(res.status).toBe(400);
    expect(service.updateTodo).not.toHaveBeenCalled();
  });
});

describe("DELETE /todos/:id", () => {
  it("hands the service the id", async () => {
    const res = await remove("7");

    expect(res.status).toBe(204);
    expect(service.deleteTodo).toHaveBeenCalledWith(7);
  });

  it("answers a signed-out caller with 401", async () => {
    vi.mocked(service.deleteTodo).mockResolvedValue(signedOut());

    expect((await remove("7")).status).toBe(401);
  });

  it("answers a missing todo with 404", async () => {
    vi.mocked(service.deleteTodo).mockResolvedValue(notFound());

    expect((await remove("7")).status).toBe(404);
  });

  it.each(["abc", "0", "-1", "1.5"])("refuses the id %s", async (id) => {
    const res = await remove(id);

    expect(res.status).toBe(400);
    expect(service.deleteTodo).not.toHaveBeenCalled();
  });
});
