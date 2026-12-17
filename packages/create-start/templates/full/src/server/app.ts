import { analyticsMiddleware } from "@fransek/start/analytics/middleware";
import { auth } from "@fransek/start/auth/instance";
import { sessionController } from "@fransek/start/auth/session-controller";
import { healthController } from "@fransek/start/db";
import { errorHandler, notFoundHandler } from "@fransek/start/error/handlers";
import { limitBody } from "@fransek/start/security/body-limit";
import { trustedOrigins } from "@fransek/start/security/origins";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { csrf } from "hono/csrf";
import { authController } from "../modules/auth/server/controller";
import { todosController } from "../modules/todos/server/controller";

export const app = new Hono().basePath("/api");

const routes = app
  .onError(errorHandler)
  .notFound(notFoundHandler)
  // Before the analytics middleware, which Hono runs only for routes
  // registered after it: an uptime monitor polling every minute would
  // otherwise be most of the `api_request` events.
  .route("/health", healthController)
  .use(analyticsMiddleware)
  // Only the app's own origins, which a same-origin request never needed. What
  // this adds is a refusal for a cross-origin preflight, and one place to
  // widen it for a client hosted elsewhere.
  .use(cors({ origin: trustedOrigins, credentials: true }))
  // Controllers authorize off the session cookie, so a cross-site form post
  // would otherwise act as whoever is signed in.
  .use(csrf())
  // Before Better Auth, so its endpoints are covered too.
  .use(limitBody())
  // Better Auth's own endpoints, which its browser client calls.
  .on(["GET", "POST"], "/auth/*", (c) => auth.handler(c.req.raw))
  // Who is signed in, which the root route puts in router context for `useSession`.
  .route("/session", sessionController)
  // Which optional sign-in paths the form may offer, such as a password reset.
  .route("/auth-features", authController)
  .route("/todos", todosController);

export type AppType = typeof routes;
