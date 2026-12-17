import { createAuthClient } from "@fransek/start/auth/create-client";
import { adminClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({ plugins: [adminClient()] });
