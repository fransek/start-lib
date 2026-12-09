import z from "zod";
import { ERROR_TYPE } from "./constants";
import type { ErrorResponse, ValidationError } from "./types";

export const validationErrorSchema = z.object({
  path: z.string(),
  message: z.string(),
}) satisfies z.ZodType<ValidationError>;

export const errorResponseSchema = z.object({
  message: z.string(),
  // Built from the merged table, so an application's own types parse too.
  type: z.enum(ERROR_TYPE),
  validationErrors: z.array(validationErrorSchema).optional(),
  requestId: z.string().optional(),
  id: z.string(),
}) satisfies z.ZodType<ErrorResponse>;
