import { createAuthClient } from "better-auth/react";

// The browser talks to its own origin. Add client plugins here.
export const authClient = createAuthClient();
