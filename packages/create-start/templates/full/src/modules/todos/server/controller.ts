import { validatePayload } from "@fransek/start/api";
import { response } from "@fransek/start/api/response";
import { Hono } from "hono";
import {
  createTodoSchema,
  todoParamsSchema,
  updateTodoSchema,
} from "./schemas";
import service from "./service";

export const todosController = new Hono()
  .get("/", async (c) => response.json(c, await service.getTodos()))
  .post("/", validatePayload("json", createTodoSchema), async (c) => {
    const { title } = c.req.valid("json");
    return response.json(c, await service.createTodo(title), 201);
  })
  .patch(
    "/:id",
    validatePayload("param", todoParamsSchema),
    validatePayload("json", updateTodoSchema),
    async (c) => {
      const { id } = c.req.valid("param");
      const { completed } = c.req.valid("json");
      return response.json(c, await service.updateTodo(id, completed));
    },
  )
  .delete("/:id", validatePayload("param", todoParamsSchema), async (c) => {
    const { id } = c.req.valid("param");
    return response.empty(c, await service.deleteTodo(id));
  });
