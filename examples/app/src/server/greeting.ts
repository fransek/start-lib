import { jsonResponse } from "@fransek/start/api/response";
import { validatePayload } from "@fransek/start/api/validation";
import { AppError } from "@fransek/start/error/error";
import { Result } from "evercatch";
import { Hono } from "hono";
import z from "zod";

const querySchema = z.object({ name: z.string().min(1).max(40) });

/**
 * Greets `name`, or fails for "error" and "pay", to show the failure path with
 * a built-in error type and with one of the app's own.
 */
function greet(name: string): Result<{ greeting: string }, AppError> {
  if (name.toLowerCase() === "pay") {
    return Result.err(
      new AppError("Asked to pay", AppError.Type.PAYMENT_REQUIRED),
    );
  }
  if (name.toLowerCase() === "error") {
    return Result.err(
      new AppError("Asked for an error", AppError.Type.FORBIDDEN, {
        capture: false,
      }),
    );
  }
  return Result.ok({ greeting: `Hello, ${name}!` });
}

export const greetingController = new Hono().get(
  "/",
  validatePayload("query", querySchema),
  (c) => jsonResponse(c, greet(c.req.valid("query").name)),
);
