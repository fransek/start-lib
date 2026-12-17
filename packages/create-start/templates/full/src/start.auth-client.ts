import { createAuthClient } from "@fransek/start/auth/create-client";

// The browser half of `src/start.auth.ts`: each server plugin's client plugin
// goes here.
export const authClient = createAuthClient();
