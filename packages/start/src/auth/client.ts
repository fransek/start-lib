import { createAuthClient } from "better-auth/react";
import { Result } from "evercatch";
import plugins from "virtual:@fransek/start/auth-client-plugins";
import { resetIdentity } from "../app/features";
import type { AuthClientPlugins } from "../app/register";
import { processAuthRequest } from "./request";

/**
 * The Better Auth browser client. It talks to the origin the app is served from,
 * so it needs no base URL.
 */
export const authClient: ReturnType<
  typeof createAuthClient<{ plugins: [...AuthClientPlugins] }>
> = createAuthClient({ plugins: [...(plugins as AuthClientPlugins)] });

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
