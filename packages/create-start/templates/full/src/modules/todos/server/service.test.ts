import { getUser, requireUser } from "@fransek/start/auth/session";
import { AppError } from "@fransek/start/error";
import { Result } from "evercatch";
import { beforeEach, describe, expect, it, vi } from "vitest";
import repository from "./repository";
import service from "./service";

// The repository and the session are the service's only dependencies, so
// mocking them leaves the service's own decisions under test: who may act, and
// what an empty result means.
vi.mock("./repository", () => ({
  default: {
    getTodos: vi.fn(),
    createTodo: vi.fn(),
    updateTodo: vi.fn(),
    deleteTodo: vi.fn(),
  },
}));

vi.mock("@fransek/start/auth/session", () => ({
  getUser: vi.fn(),
  requireUser: vi.fn(),
}));

const viewer = {
  id: "user-1",
  name: "Ada",
  email: "ada@example.com",
  image: null,
};

const todo = { id: 1, title: "Hello", completed: false };

const databaseError = new AppError("Connection lost", AppError.Type.DATABASE);
const authError = new AppError("No session", AppError.Type.AUTH);
const sessionStoreError = new AppError("Store down", AppError.Type.TECHNICAL);

const signedOut = () =>
  vi.mocked(requireUser).mockResolvedValue(Result.err(authError));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getUser).mockResolvedValue(Result.ok(viewer));
  vi.mocked(requireUser).mockResolvedValue(Result.ok(viewer));
});

describe("getTodos", () => {
  it("returns the session's user's todos", async () => {
    vi.mocked(repository.getTodos).mockResolvedValue(Result.ok([todo]));

    const [, todos] = await service.getTodos();

    expect(repository.getTodos).toHaveBeenCalledWith(viewer.id);
    expect(todos).toEqual([todo]);
  });

  // The list is on the landing page, which a signed-out visitor can reach.
  it("gives a signed-out visitor none, without asking the database", async () => {
    vi.mocked(getUser).mockResolvedValue(Result.ok(null));

    const [error, todos] = await service.getTodos();

    expect(error).toBeNull();
    expect(todos).toEqual([]);
    expect(repository.getTodos).not.toHaveBeenCalled();
  });

  it("propagates a failed session lookup unchanged", async () => {
    vi.mocked(getUser).mockResolvedValue(Result.err(sessionStoreError));

    const [error] = await service.getTodos();

    expect(error).toBe(sessionStoreError);
    expect(repository.getTodos).not.toHaveBeenCalled();
  });
});

describe("createTodo", () => {
  it("writes the todo as the session's user", async () => {
    vi.mocked(repository.createTodo).mockResolvedValue(Result.ok([todo]));

    const [, created] = await service.createTodo("Hello");

    expect(created).toEqual(todo);
    expect(repository.createTodo).toHaveBeenCalledWith(viewer.id, "Hello");
  });

  it("refuses a signed-out caller", async () => {
    signedOut();

    const [error] = await service.createTodo("Hello");

    expect(error).toBe(authError);
    expect(repository.createTodo).not.toHaveBeenCalled();
  });

  it("treats an insert returning nothing as a failure", async () => {
    vi.mocked(repository.createTodo).mockResolvedValue(Result.ok([]));

    const [error] = await service.createTodo("Hello");

    expect(error?.type).toBe(AppError.Type.DATABASE);
  });

  it("propagates the repository's error unchanged", async () => {
    vi.mocked(repository.createTodo).mockResolvedValue(
      Result.err(databaseError),
    );

    const [error] = await service.createTodo("Hello");

    expect(error).toBe(databaseError);
  });
});

describe("updateTodo", () => {
  it("updates as the session's user", async () => {
    const done = { ...todo, completed: true };
    vi.mocked(repository.updateTodo).mockResolvedValue(Result.ok([done]));

    const [, updated] = await service.updateTodo(1, true);

    expect(updated).toEqual(done);
    expect(repository.updateTodo).toHaveBeenCalledWith(1, viewer.id, true);
  });

  it("refuses a signed-out caller", async () => {
    signedOut();

    const [error] = await service.updateTodo(1, true);

    expect(error).toBe(authError);
    expect(repository.updateTodo).not.toHaveBeenCalled();
  });

  // Someone else's todo updates no row, the same as a missing one.
  it("reports no updated row as NOT_FOUND", async () => {
    vi.mocked(repository.updateTodo).mockResolvedValue(Result.ok([]));

    const [error] = await service.updateTodo(1, true);

    expect(error?.type).toBe(AppError.Type.NOT_FOUND);
  });
});

describe("deleteTodo", () => {
  it("deletes as the session's user", async () => {
    vi.mocked(repository.deleteTodo).mockResolvedValue(Result.ok([{ id: 1 }]));

    const [error] = await service.deleteTodo(1);

    expect(error).toBeNull();
    expect(repository.deleteTodo).toHaveBeenCalledWith(1, viewer.id);
  });

  it("refuses a signed-out caller", async () => {
    signedOut();

    const [error] = await service.deleteTodo(1);

    expect(error).toBe(authError);
    expect(repository.deleteTodo).not.toHaveBeenCalled();
  });

  it("reports no deleted row as NOT_FOUND", async () => {
    vi.mocked(repository.deleteTodo).mockResolvedValue(Result.ok([]));

    const [error] = await service.deleteTodo(1);

    expect(error?.type).toBe(AppError.Type.NOT_FOUND);
  });
});
