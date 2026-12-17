import { analyticsMiddleware } from "@fransek/start/analytics/server";
import { auth, sessionController } from "@fransek/start/auth/server";
import { errorHandler, notFoundHandler } from "@fransek/start/error/server";
import { limitBody, trustedOrigins } from "@fransek/start/security/server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { csrf } from "hono/csrf";
import { greetingController } from "./greeting";

export const app = new Hono().basePath("/api");

const routes = app
  .onError(errorHandler)
  .notFound(notFoundHandler)
  .use(analyticsMiddleware)
  .use(cors({ origin: trustedOrigins, credentials: true }))
  .use(csrf())
  .use(limitBody())
  .on(["GET", "POST"], "/auth/*", (c) => auth.handler(c.req.raw))
  .route("/session", sessionController)
  .route("/greeting", greetingController);

export type AppType = typeof routes;
