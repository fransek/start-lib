import { analyticsMiddleware } from "@fransek/start/analytics/middleware";
import { auth } from "@fransek/start/auth/auth";
import { sessionController } from "@fransek/start/auth/session-controller";
import { errorHandler, notFoundHandler } from "@fransek/start/error/handlers";
import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { todosController } from "../modules/todos/server/controller";

export const app = new Hono().basePath("/api");

const routes = app
  .onError(errorHandler)
  .notFound(notFoundHandler)
  .use(analyticsMiddleware)
  .use(csrf())
  // Better Auth's own endpoints, which its browser client calls.
  .on(["GET", "POST"], "/auth/*", (c) => auth.handler(c.req.raw))
  // Who is signed in, which the root route loads for `useSession`.
  .route("/session", sessionController)
  .route("/todos", todosController);

export type AppType = typeof routes;
