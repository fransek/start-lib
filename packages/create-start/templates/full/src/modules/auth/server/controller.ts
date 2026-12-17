import { response } from "@fransek/start/api/response";
import { authFeatures } from "@fransek/start/auth/create";
import type { AppError } from "@fransek/start/error";
import type { Result } from "evercatch";
import { Hono } from "hono";

// Typed rather than built with `Result.ok`, whose error half is `never`, which
// `response.json` cannot serialize a type for.
const features: Result<typeof authFeatures, AppError> = [null, authFeatures];

/**
 * Which of the optional sign-in paths this deployment offers. Only the server
 * can tell, since the email provider's key is a secret, so the form asks
 * rather than reading a build-time flag.
 */
export const authController = new Hono().get("/", (c) =>
  response.json(c, features),
);
