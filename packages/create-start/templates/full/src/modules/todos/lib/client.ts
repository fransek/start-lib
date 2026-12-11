import { client, invokeRPC } from "@fransek/start/api";

/** The module's loader: the page calls it through `Todos.loader`. */
async function getTodos() {
  const req = client.api.todos.$get();
  return await invokeRPC(req);
}

async function createTodo(title: string) {
  const req = client.api.todos.$post({ json: { title } });
  return await invokeRPC(req);
}

async function updateTodo(id: number, completed: boolean) {
  const req = client.api.todos[":id"].$patch({
    param: { id: String(id) },
    json: { completed },
  });
  return await invokeRPC(req);
}

async function deleteTodo(id: number) {
  const req = client.api.todos[":id"].$delete({ param: { id: String(id) } });
  return await invokeRPC(req);
}

export default {
  getTodos,
  createTodo,
  updateTodo,
  deleteTodo,
};
