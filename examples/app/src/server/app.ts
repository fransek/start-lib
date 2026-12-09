import { analyticsMiddleware } from "@fransek/start/analytics/middleware";
import { errorHandler, notFoundHandler } from "@fransek/start/error/handlers";
import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { greetingController } from "./greeting";

export const app = new Hono().basePath("/api");

const routes = app
  .onError(errorHandler)
  .notFound(notFoundHandler)
  .use(analyticsMiddleware)
  .use(csrf())
  .route("/greeting", greetingController);

export type AppType = typeof routes;
