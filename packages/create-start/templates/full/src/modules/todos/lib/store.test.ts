import { createFieldState } from "@fransek/form";
import { invalidateTags } from "@fransek/start/cache";
import { AppError } from "@fransek/start/error";
import { toast } from "@fransek/start/toast";
import { Result } from "evercatch";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TODOS_TAG } from "./cache";
import client from "./client";
import { createTodosStore } from "./store";

// The API client is the layer below the store, and the only one it talks to.
vi.mock("./client", () => ({
  default: { createTodo: vi.fn(), updateTodo: vi.fn(), deleteTodo: vi.fn() },
}));

// Observed: which cached loads a write drops is the store's to decide.
vi.mock("@fransek/start/cache", () => ({ invalidateTags: vi.fn() }));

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
    store.actions.setInput(createFieldState(input));
    return store;
  };

  it("sends the trimmed draft, then lists the todo and clears the field", async () => {
    const created = { id: 4, title: "Hello", completed: false };
    vi.mocked(client.createTodo).mockResolvedValue(Result.ok(created));
    const store = storeWithDraft();

    await store.actions.createTodo();

    expect(client.createTodo).toHaveBeenCalledWith("Hello");
    expect(store.get()).toEqual({
      todos: [created, older],
      input: createFieldState(""),
    });
  });

  it("shows a field the server rejected under the input", async () => {
    const invalid = new AppError("Invalid", AppError.Type.VALIDATION, {
      validationErrors: [{ path: "title", message: "Too long" }],
    });
    vi.mocked(client.createTodo).mockResolvedValue(Result.err(invalid));
    const store = storeWithDraft();

    await store.actions.createTodo();

    expect(store.get().todos).toEqual([older]);
    expect(store.get().input).toMatchObject({
      value: "  Hello  ",
      errorMessage: "Too long",
      isValid: false,
    });
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("keeps the draft and toasts any other failure", async () => {
    vi.mocked(client.createTodo).mockResolvedValue(Result.err(failure));
    const store = storeWithDraft();

    await store.actions.createTodo();

    expect(toast.error).toHaveBeenCalledWith(failure);
    expect(store.get().todos).toEqual([older]);
    expect(store.get().input.value).toBe("  Hello  ");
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

describe("cache invalidation", () => {
  const writes = [
    {
      name: "createTodo",
      mock: client.createTodo,
      run: (store: ReturnType<typeof createTodosStore>) => {
        store.actions.setInput(createFieldState("Hello"));
        return store.actions.createTodo();
      },
    },
    {
      name: "toggleTodo",
      mock: client.updateTodo,
      run: (store: ReturnType<typeof createTodosStore>) =>
        store.actions.toggleTodo(older),
    },
    {
      name: "deleteTodo",
      mock: client.deleteTodo,
      run: (store: ReturnType<typeof createTodosStore>) =>
        store.actions.deleteTodo(older),
    },
  ];

  it.each(writes)(
    "$name drops the cached list once the server answers",
    async ({ mock, run }) => {
      let answer!: (value: unknown) => void;
      vi.mocked(mock).mockReturnValue(
        new Promise((resolve) => (answer = resolve)) as never,
      );

      const pending = run(createTodosStore([older]));
      expect(invalidateTags).not.toHaveBeenCalled();

      answer(Result.ok({ id: 4, title: "Hello", completed: false }));
      await pending;
      expect(invalidateTags).toHaveBeenCalledExactlyOnceWith(TODOS_TAG);
    },
  );

  it.each(writes)(
    "$name drops it after a failure too",
    async ({ mock, run }) => {
      vi.mocked(mock).mockResolvedValue(Result.err(failure));

      await run(createTodosStore([older]));

      expect(invalidateTags).toHaveBeenCalledExactlyOnceWith(TODOS_TAG);
    },
  );
});
