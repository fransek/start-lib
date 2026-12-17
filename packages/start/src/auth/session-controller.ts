import type { Result } from "evercatch";
import { Hono } from "hono";
import { response } from "../api/response";
import type { AppError } from "../error/error";
import type { SerializedSession } from "./dates";
import { serializeSession } from "./dates";
import type { SessionUser } from "./session";
import { getUser } from "./session";

/**
 * Who is signed in, for `getSession`. Mounted on the API server at
 * `/api/session` rather than under `/api/auth`, which is Better Auth's.
 *
 * A failed lookup degrades to signed-out rather than failing every route on the
 * page. `getUser` has already reported it, and treating a session store hiccup
 * as "not signed in" shows a sign-in link, where a failure would show an error
 * page in place of the whole app.
 */
export const sessionController = new Hono().get("/", async (c) => {
  const [error, user] = await getUser();
  const session: Result<SerializedSession<SessionUser> | null, AppError> = [
    null,
    error || !user ? null : serializeSession(user),
  ];
  return response.json(c, session);
});

// Never called: it only names the type the browser's session client is built
// from, since the application's `AppType` may not be registered.
function mountSessionController() {
  return new Hono().route("/api/session", sessionController);
}

/** `sessionController` as mounted at `/api/session`, for the RPC client. */
export type SessionApp = ReturnType<typeof mountSessionController>;
