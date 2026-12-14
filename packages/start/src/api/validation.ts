import { zValidator } from "@hono/zod-validator";
import type { ValidationTargets } from "hono";
import type z from "zod";
import { AppError } from "../error/error";
import type { ValidationError } from "../error/types";

type ErrorIssue = {
  path?: ReadonlyArray<PropertyKey>;
  message: string;
};

const mapValidationErrors = (issues: ErrorIssue[]): ValidationError[] => {
  return issues.map((issue) => ({
    path: issue.path?.map((segment) => String(segment)).join(".") || "body",
    message: issue.message,
  }));
};

/**
 * Validates part of a request against a Zod schema, exposing the parsed value
 * through `c.req.valid(target)`. A failure throws a `VALIDATION` error carrying
 * one entry per issue, so the client gets the same field-level errors the form
 * renders instead of Hono's default response.
 */
export const validatePayload = <
  TTarget extends keyof ValidationTargets,
  TSchema extends z.ZodType,
>(
  target: TTarget,
  schema: TSchema,
) =>
  zValidator(target, schema, (result) => {
    if (result.success) return;

    throw new AppError("Invalid request payload", AppError.Type.VALIDATION, {
      validationErrors: mapValidationErrors(result.error.issues),
      description: "Validating request payload",
      context: { target },
    });
  });
