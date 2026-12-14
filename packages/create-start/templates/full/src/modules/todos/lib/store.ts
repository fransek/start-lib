import type { FieldState } from "@fransek/form";
import { createFieldState, setErrorMessage } from "@fransek/form";
import { invalidateTags } from "@fransek/start/cache";
import type { AppError } from "@fransek/start/error";
import { toast } from "@fransek/start/toast";
import { createStore } from "dharma-core/createStore";
import type { InferOk } from "evercatch";
import { useMemo } from "react";
import { TODOS_TAG } from "./cache";
import client from "./client";

export type Todo = InferOk<typeof client.getTodos>[number];

export type TodosState = {
  todos: Todo[];
  input: FieldState<string>;
};

function initializeState(todos: Todo[]): TodosState {
  return { todos, input: createFieldState("") };
}

/** Built from loader data, which does not exist until the module renders. */
export const createTodosStore = (todos: Todo[]) =>
  createStore({
    initialState: initializeState(todos),
    actions: ({ get, set }) => {
      const setCompleted = (id: number, completed: boolean) =>
        // In place, not re-sorted into the repository's open-first order: a
        // todo that jumps away as it is ticked is hard to untick by mistake.
        set((state) => ({
          todos: state.todos.map((todo) =>
            todo.id === id ? { ...todo, completed } : todo,
          ),
        }));

      /** Inline for a field the server rejected, a toast for anything else. */
      const showError = (error: AppError) => {
        const message = error.getValidationErrorByPath("title");
        if (message) set({ input: setErrorMessage(get().input, message) });
        else toast.error(error);
      };

      // Whether it failed or not: a request that timed out may still have
      // reached the server, and a reload is all an extra invalidation costs.
      const write = async <T>(request: Promise<T>) => {
        const result = await request;
        invalidateTags(TODOS_TAG);
        return result;
      };

      return {
        setInput: (input: FieldState<string>) => set({ input }),
        /**
         * Waits for the server: a new todo has no id to render or change by.
         * The form has validated the draft by the time this runs.
         */
        createTodo: async () => {
          const [error, todo] = await write(
            client.createTodo(get().input.value.trim()),
          );

          if (error) return showError(error);
          set((state) => ({
            todos: [todo, ...state.todos],
            input: createFieldState(""),
          }));
        },
        /** Ticks the box before the server has answered. */
        toggleTodo: async (todo: Todo) => {
          const completed = !todo.completed;
          setCompleted(todo.id, completed);

          const [error] = await write(client.updateTodo(todo.id, completed));

          if (error) {
            showError(error);
            setCompleted(todo.id, todo.completed);
          }
        },
        /** Takes the todo off screen before the server has answered. */
        deleteTodo: async (todo: Todo) => {
          const index = get().todos.findIndex(({ id }) => id === todo.id);
          set((state) => ({
            todos: state.todos.filter(({ id }) => id !== todo.id),
          }));

          const [error] = await write(client.deleteTodo(todo.id));

          if (error) {
            showError(error);
            // At its old index rather than re-sorted: todos ticked since the
            // load are out of the repository's order, and sorting would move
            // them.
            set((state) => ({ todos: state.todos.toSpliced(index, 0, todo) }));
          }
        },
      };
    },
  });

export type TodosStore = ReturnType<typeof createTodosStore>;

/** One store per load: a retry's new data has to replace what is on screen. */
export function useTodosStore(todos: Todo[]) {
  return useMemo(() => createTodosStore(todos), [todos]);
}
