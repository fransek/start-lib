import { api, resultOf } from "@fransek/start/api";

/** The module's loader: the page calls it through `Todos.loader`. */
async function getTodos() {
  const req = api.todos.$get();
  return await resultOf(req);
}

async function createTodo(title: string) {
  const req = api.todos.$post({ json: { title } });
  return await resultOf(req);
}

async function updateTodo(id: number, completed: boolean) {
  const req = api.todos[":id"].$patch({
    param: { id: String(id) },
    json: { completed },
  });
  return await resultOf(req);
}

async function deleteTodo(id: number) {
  const req = api.todos[":id"].$delete({ param: { id: String(id) } });
  return await resultOf(req);
}

export default {
  getTodos,
  createTodo,
  updateTodo,
  deleteTodo,
};
