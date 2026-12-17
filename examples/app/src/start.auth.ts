import { createAuth } from "@fransek/start/auth/create";
import { admin } from "better-auth/plugins";

// The admin plugin's columns (`user.role`, `session.impersonatedBy`, …) are in
// `src/db/schema.ts`, which is where a plugin's fields have to be added.
export const auth = createAuth({ plugins: [admin()] });
