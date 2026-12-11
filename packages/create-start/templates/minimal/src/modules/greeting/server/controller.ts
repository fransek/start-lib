import { validatePayload } from "@fransek/start/api";
import { jsonResponse } from "@fransek/start/api/response";
import { Hono } from "hono";
import { greetingQuerySchema } from "./schemas";
import service from "./service";

export const greetingController = new Hono().get(
  "/",
  validatePayload("query", greetingQuerySchema),
  (c) => jsonResponse(c, service.greet(c.req.valid("query").name)),
);
