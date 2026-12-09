import z from "zod";

/**
 * An optional variable. A blank one counts as unset, because copying
 * `.env.example` leaves every variable present and empty.
 */
export function optional<T extends z.ZodType>(schema: T) {
  return z.preprocess(
    (value) => (value === "" ? undefined : value),
    schema.optional(),
  );
}

/**
 * Parses an environment against `schema`, throwing one error that lists every
 * missing or malformed variable rather than stopping at the first.
 */
export function parseEnv<T extends z.ZodType>(
  schema: T,
  source: Record<string, unknown>,
): z.infer<T> {
  const result = schema.safeParse(source);
  if (result.success) return result.data;

  const problems = result.error.issues.map((issue) => {
    const name = issue.path.join(".");
    const message = source[name] === undefined ? "missing" : issue.message;
    return `  ${name}: ${message}`;
  });
  throw new Error(
    [
      "Invalid environment variables:",
      ...problems,
      "See .env.example for what each one is for.",
    ].join("\n"),
  );
}
