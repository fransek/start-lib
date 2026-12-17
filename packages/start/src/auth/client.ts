import { Result } from "evercatch";
import { authClient } from "../app/auth-client";
import { resetIdentity } from "../app/features";
import { processAuthRequest } from "./request";

/**
 * The application's Better Auth browser client, from
 * `src/start.auth-client.ts`, typed by its plugins once registered as
 * `authClient`.
 */
export { authClient };

/**
 * Signs the user out and drops their analytics identity — only once the request
 * has succeeded, since a failed sign-out leaves the same user signed in.
 */
export async function signOut() {
  const result = await processAuthRequest(authClient.signOut(), {
    description: "Signing out",
  });

  const [error] = result;
  if (error) return Result.err(error);

  resetIdentity();
  return result;
}

/**
 * The signed-in user as the browser's auth client sees them, or `null`. For
 * code that runs outside the router, such as analytics identifying a returning
 * visitor; inside it, use `useSession`.
 */
export async function getClientUser() {
  const { data } = await authClient.getSession();
  return data?.user ?? null;
}
