import { Result, ResultAsync } from "evercatch";
import { auth } from "../app/auth";
import type { RegisteredAuth } from "../app/register";
import { AppError } from "../error/error";
import { getRequestContext } from "../request/context";

type InferredUser = RegisteredAuth["$Infer"]["Session"]["user"];

// The fields Better Auth itself gives every user, which `SessionUser` narrows
// to the few callers use. Its timestamps would arrive in the browser as
// strings, since the session crosses `/api/session` as JSON.
type CoreUserField =
  keyof StartAuthUser | "emailVerified" | "createdAt" | "updatedAt";
type StartAuthUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
};

/**
 * The signed-in user, as every server-side caller needs them, with the fields
 * the application's auth plugins add (the admin plugin's `role`, say) once
 * its instance is registered as `auth`.
 */
export type SessionUser = StartAuthUser & Omit<InferredUser, CoreUserField>;

/**
 * The session behind a request's cookies, or `null` for a signed-out visitor.
 *
 * Derives the request context's `user`; read it through `getUser`.
 */
export async function userFromRequest(request: Request) {
  const [error, session] = await ResultAsync.from(
    auth.api.getSession({ headers: request.headers }),
    // A lookup that throws is the session store failing, not a caller without
    // one — a 401 here would tell a signed-in user to sign in again.
    (e) =>
      AppError.from(e, AppError.Type.TECHNICAL, {
        description: "Reading session",
      }),
  );
  if (error) return Result.err(error);
  return Result.ok((session?.user as SessionUser | undefined) ?? null);
}

/**
 * The signed-in user of the current request, or `null`. Server-only, and
 * shared because a module may not import another: the services of different
 * modules, and the root route, all answer "who is asking?" the same
 * way.
 *
 * A missing session is `null` rather than a failure — a signed-out visitor is
 * an expected caller for anything readable. Use `requireUser` where it is not.
 *
 * The lookup is the request context's, so it runs once however many loaders
 * and services ask during one request.
 */
export async function getUser() {
  const context = getRequestContext();
  if (!context) {
    return Result.err(
      new AppError(
        "No request to read a session from",
        AppError.Type.TECHNICAL,
        {
          description: "Reading session",
        },
      ),
    );
  }
  return await context.user();
}

/**
 * `getUser`, but a request without a session is an `AUTH` failure — a 401 once
 * the controller serializes it, and the error a loader hands its module.
 */
export async function requireUser() {
  const [error, user] = await getUser();
  if (error) return Result.err(error);
  if (!user) {
    return Result.err(
      new AppError("No session", AppError.Type.AUTH, {
        description: "Requiring a signed-in user",
      }),
    );
  }
  return Result.ok(user);
}
