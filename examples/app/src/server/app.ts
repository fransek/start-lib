import { analyticsMiddleware } from "@fransek/start/analytics/middleware";
import { auth } from "@fransek/start/auth/instance";
import { sessionController } from "@fransek/start/auth/session-controller";
import { errorHandler, notFoundHandler } from "@fransek/start/error/handlers";
import { limitBody } from "@fransek/start/security/body-limit";
import { trustedOrigins } from "@fransek/start/security/origins";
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
