import { Result, ResultAsync } from "evercatch";
import type { JSONParsed } from "hono/utils/types";
import { auth } from "../app/auth";
import type { RegisteredAuth } from "../app/register";
import { AppError } from "../error/error";
import { getRequestContext } from "../request/context";

type InferredSession = RegisteredAuth["$Infer"]["Session"];
type InferredUser = InferredSession["user"];

// The fields Better Auth itself gives every user, which `SessionUser` narrows
// to the few callers use, so a test or a fake session need not spell out
// timestamps nothing reads.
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
 * `SessionUser` as `/api/session` sends it, and so as `getSession`,
 * `useSession`, the root route's context and the guards hold it, on the server
 * render as well as in the browser: JSON, so a plugin's `Date` fields (the
 * admin plugin's `banExpires`, say) are ISO strings. Only the server knows
 * which strings were `Date`s, and a user-typed field such as `name` can hold
 * one, so nothing guesses: parse the field where it is used.
 */
export type SerializedSessionUser = JSONParsed<SessionUser>;

/**
 * The signed-in user and their Better Auth session, with the fields the
 * application's plugins add to both (the admin plugin's
 * `session.impersonatedBy`, say).
 */
export type AuthSession = {
  user: SessionUser;
  session: InferredSession["session"];
};

/**
 * The session behind a request's cookies, or `null` for a signed-out visitor.
 *
 * Derives the request context's `session`; read it through `getAuthSession`
 * or `getUser`.
 */
export async function sessionFromRequest(request: Request) {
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
  return Result.ok((session as AuthSession | null | undefined) ?? null);
}

/**
 * The current request's user and Better Auth session, or `null`, for what
 * `getUser` leaves out: the session's own fields, such as when it expires or
 * whom an admin is impersonating. Server-only; the lookup is the one
 * `getUser` shares.
 */
export async function getAuthSession() {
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
  return await context.session();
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
  const [error, session] = await getAuthSession();
  if (error) return Result.err(error);
  return Result.ok(session?.user ?? null);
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
