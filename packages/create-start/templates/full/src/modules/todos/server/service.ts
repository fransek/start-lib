import { getUser, requireUser } from "@fransek/start/auth/session";
import { AppError } from "@fransek/start/error";
import type { InferOk } from "evercatch";
import { Result } from "evercatch";
import repository from "./repository";

/**
 * A signed-out visitor can reach the page these are on and simply has none:
 * that is an empty list rather than a failure, so `getUser` rather than
 * `requireUser`.
 */
async function getTodos() {
  const [userError, user] = await getUser();
  if (userError) return Result.err(userError);

  if (!user) {
    // Typed, not inferred: an untyped `[]` would make one branch of the return
    // an array of `never`.
    const todos: InferOk<typeof repository.getTodos> = [];
    return Result.ok(todos);
  }
  return await repository.getTodos(user.id);
}

/** The owner is the session's, never the payload's. */
async function createTodo(title: string) {
  const [userError, user] = await requireUser();
  if (userError) return Result.err(userError);

  const [error, rows] = await repository.createTodo(user.id, title);
  if (error) return Result.err(error);

  const todo = rows.at(0);
  if (!todo) {
    return Result.err(
      new AppError("Insert returned no rows", AppError.Type.DATABASE, {
        description: "Creating todo",
        context: { userId: user.id },
      }),
    );
  }
  return Result.ok(todo);
}

/**
 * Someone else's todo and one that does not exist are the same `NOT_FOUND`
 * here and in `deleteTodo`: a distinct refusal would confirm to anyone that an
 * id is taken.
 */
async function updateTodo(id: number, completed: boolean) {
  const [userError, user] = await requireUser();
  if (userError) return Result.err(userError);

  const [error, rows] = await repository.updateTodo(id, user.id, completed);
  if (error) return Result.err(error);

  const todo = rows.at(0);
  if (!todo) return Result.err(notFound("Updating todo", id, user.id));
  return Result.ok(todo);
}

async function deleteTodo(id: number) {
  const [userError, user] = await requireUser();
  if (userError) return Result.err(userError);

  const [error, rows] = await repository.deleteTodo(id, user.id);
  if (error) return Result.err(error);

  if (rows.length === 0) {
    return Result.err(notFound("Deleting todo", id, user.id));
  }
  return Result.ok(null);
}

const notFound = (description: string, id: number, userId: string) =>
  new AppError("Todo not found", AppError.Type.NOT_FOUND, {
    description,
    context: { id, userId },
  });

export default {
  getTodos,
  createTodo,
  updateTodo,
  deleteTodo,
};
