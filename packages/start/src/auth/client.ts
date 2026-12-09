import { createAuthClient } from "better-auth/react";
import { Result } from "evercatch";
import { resetIdentity } from "../analytics/utils";
import { processAuthRequest } from "./request";

/**
 * The Better Auth browser client. It talks to the origin the app is served from,
 * so it needs no base URL.
 */
export const authClient = createAuthClient();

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
