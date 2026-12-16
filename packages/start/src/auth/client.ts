import { Result } from "evercatch";
import { authClient } from "virtual:@fransek/start/auth-client";
import { resetIdentity } from "../app/features";
import { processAuthRequest } from "./request";

/**
 * Signs the user out and drops their analytics identity — only once the request
 * has succeeded, since a failed sign-out leaves the same user signed in.
 */
export async function signOut() {
  if (!authClient) return Result.ok({ success: true });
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
  if (!authClient) return null;
  const { data } = await authClient.getSession();
  return data?.user ?? null;
}
