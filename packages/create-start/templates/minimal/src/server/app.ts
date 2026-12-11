import { errorHandler, notFoundHandler } from "@fransek/start/error/handlers";
import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { greetingController } from "../modules/greeting/server/controller";

export const app = new Hono().basePath("/api");

const routes = app
  .onError(errorHandler)
  .notFound(notFoundHandler)
  .use(csrf())
  .route("/greeting", greetingController);

export type AppType = typeof routes;
