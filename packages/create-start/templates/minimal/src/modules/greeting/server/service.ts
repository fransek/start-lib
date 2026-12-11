import { AppError } from "@fransek/start/error";
import { Result } from "evercatch";

/** Greets `name`, or fails for the name "error", to show the failure path. */
function greet(name: string): Result<{ greeting: string }, AppError> {
  if (name.toLowerCase() === "error") {
    return Result.err(
      new AppError("Asked for an error", AppError.Type.FORBIDDEN, {
        capture: false,
      }),
    );
  }
  return Result.ok({ greeting: `Hello, ${name}!` });
}

export default { greet };
