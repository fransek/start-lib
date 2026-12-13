import { AppError } from "@fransek/start/error";
import { toast } from "@fransek/start/toast";
import { Result } from "evercatch";
import { beforeEach, describe, expect, it, vi } from "vitest";
import client from "./client";
import { createTodosStore } from "./store";

// The API client is the layer below the store, and the only one it talks to.
vi.mock("./client", () => ({
  default: { createTodo: vi.fn(), updateTodo: vi.fn(), deleteTodo: vi.fn() },
}));

// Toasts are observed rather than shown: the viewport is the root route's.
vi.mock("@fransek/start/toast", () => ({ toast: { error: vi.fn() } }));

// In the repository's order: open newest first, then completed.
const newer = { id: 3, title: "Newer", completed: false };
const older = { id: 2, title: "Older", completed: false };
const done = { id: 1, title: "Done", completed: true };

const failure = new AppError("Refused", AppError.Type.TECHNICAL);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("createTodo", () => {
  const storeWithDraft = (input = "  Hello  ") => {
    const store = createTodosStore([older]);
    store.actions.setInput(input);
    return store;
  };

  it("sends the trimmed draft, then lists the todo and clears the field", async () => {
    const created = { id: 4, title: "Hello", completed: false };
    vi.mocked(client.createTodo).mockResolvedValue(Result.ok(created));
    const store = storeWithDraft();

    await store.actions.createTodo();

    expect(client.createTodo).toHaveBeenCalledWith("Hello");
    expect(store.get()).toMatchObject({
      todos: [created, older],
      input: "",
      inputError: undefined,
      isPending: false,
    });
  });

  it("rejects an empty draft without asking the server", async () => {
    const store = storeWithDraft("   ");

    await store.actions.createTodo();

    expect(client.createTodo).not.toHaveBeenCalled();
    expect(store.get().inputError).toBeTruthy();
  });

  it("shows a field the server rejected under the input", async () => {
    const invalid = new AppError("Invalid", AppError.Type.VALIDATION, {
      validationErrors: [{ path: "title", message: "Too long" }],
    });
    vi.mocked(client.createTodo).mockResolvedValue(Result.err(invalid));
    const store = storeWithDraft();

    await store.actions.createTodo();

    expect(store.get()).toMatchObject({
      todos: [older],
      input: "  Hello  ",
      inputError: "Too long",
      isPending: false,
    });
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("keeps the draft and toasts any other failure", async () => {
    vi.mocked(client.createTodo).mockResolvedValue(Result.err(failure));
    const store = storeWithDraft();

    await store.actions.createTodo();

    expect(toast.error).toHaveBeenCalledWith(failure);
    expect(store.get()).toMatchObject({
      todos: [older],
      input: "  Hello  ",
      isPending: false,
    });
  });
});

describe("toggleTodo", () => {
  it("ticks the todo off in place before the server answers", () => {
    vi.mocked(client.updateTodo).mockReturnValue(new Promise(() => {}));
    const store = createTodosStore([newer, older, done]);

    void store.actions.toggleTodo(newer);

    expect(client.updateTodo).toHaveBeenCalledWith(newer.id, true);
    expect(store.get().todos).toEqual([
      { ...newer, completed: true },
      older,
      done,
    ]);
  });

  it("unticks it back and toasts on failure", async () => {
    vi.mocked(client.updateTodo).mockResolvedValue(Result.err(failure));
    const store = createTodosStore([newer, older, done]);

    await store.actions.toggleTodo(newer);

    expect(store.get().todos).toEqual([newer, older, done]);
    expect(toast.error).toHaveBeenCalledWith(failure);
  });
});

describe("deleteTodo", () => {
  it("removes the todo before the server answers", () => {
    vi.mocked(client.deleteTodo).mockReturnValue(new Promise(() => {}));
    const store = createTodosStore([newer, older, done]);

    void store.actions.deleteTodo(newer);

    expect(store.get().todos).toEqual([older, done]);
  });

  it("puts the todo back in its place and toasts on failure", async () => {
    vi.mocked(client.deleteTodo).mockResolvedValue(Result.err(failure));
    const store = createTodosStore([newer, older, done]);

    for (const todo of [newer, older, done]) {
      await store.actions.deleteTodo(todo);
      expect(store.get().todos).toEqual([newer, older, done]);
    }

    expect(toast.error).toHaveBeenCalledWith(failure);
  });
});
