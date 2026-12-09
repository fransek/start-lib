import { createIsomorphicFn } from "@tanstack/react-start";
import { Result } from "evercatch";
import { getRequestContext } from "../request/context";

export type LogLevel = "debug" | "info" | "warn" | "error";

export type LogFields = Record<string, unknown>;

function getRequestFields() {
  const context = getRequestContext();
  return { requestId: context?.requestId, vercelId: context?.vercelId };
}

// `JSON.stringify` writes an `Error` as `{}`, since none of its properties are
// enumerable, and throws on a `bigint`.
function replacer(_key: string, value: unknown) {
  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      stack: value.stack,
      cause: value.cause,
    };
  }
  if (typeof value === "bigint") return value.toString();
  return value;
}

function serialize(level: LogLevel, message: string, fields: LogFields) {
  const ids = getRequestFields();
  return Result.tryOrElse(
    () => JSON.stringify({ level, message, ...ids, ...fields }, replacer),
    // A circular `context`, most likely. Logging is how a failure gets seen,
    // so it must not become one: the entry goes out without its fields.
    () =>
      JSON.stringify({
        level,
        message,
        ...ids,
        logError: "Fields could not be serialized",
      }),
  );
}

const write = createIsomorphicFn()
  .server((level: LogLevel, message: string, fields: LogFields) => {
    console[level](serialize(level, message, fields));
  })
  // Devtools shows an object, and an error's stack, better than it shows JSON.
  .client((level: LogLevel, message: string, fields: LogFields) => {
    console[level](message, fields);
  });

/**
 * Writes one entry to the console. On the server it is a single JSON line,
 * carrying the request's `requestId` and Vercel's `x-vercel-id`, which Vercel's
 * runtime logs and any log drain can search by field.
 *
 * An `AppError` logs itself, so this is for what is worth recording without
 * being a failure. Keep personal data out of `fields`: they go wherever the
 * deployment's logs go.
 */
export const log = {
  debug: (message: string, fields: LogFields = {}) =>
    write("debug", message, fields),
  info: (message: string, fields: LogFields = {}) =>
    write("info", message, fields),
  warn: (message: string, fields: LogFields = {}) =>
    write("warn", message, fields),
  error: (message: string, fields: LogFields = {}) =>
    write("error", message, fields),
};
