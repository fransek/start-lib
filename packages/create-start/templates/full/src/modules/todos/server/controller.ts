import { validatePayload } from "@fransek/start/api";
import { emptyResponse, jsonResponse } from "@fransek/start/api/response";
import { Hono } from "hono";
import {
  createTodoSchema,
  todoParamsSchema,
  updateTodoSchema,
} from "./schemas";
import service from "./service";

export const todosController = new Hono()
  .get("/", async (c) => jsonResponse(c, await service.getTodos()))
  .post("/", validatePayload("json", createTodoSchema), async (c) => {
    const { title } = c.req.valid("json");
    return jsonResponse(c, await service.createTodo(title), 201);
  })
  .patch(
    "/:id",
    validatePayload("param", todoParamsSchema),
    validatePayload("json", updateTodoSchema),
    async (c) => {
      const { id } = c.req.valid("param");
      const { completed } = c.req.valid("json");
      return jsonResponse(c, await service.updateTodo(id, completed));
    },
  )
  .delete("/:id", validatePayload("param", todoParamsSchema), async (c) => {
    const { id } = c.req.valid("param");
    return emptyResponse(c, await service.deleteTodo(id));
  });
