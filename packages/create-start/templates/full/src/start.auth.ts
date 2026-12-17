import { createAuth } from "@fransek/start/auth/create";

// Better Auth with the package's defaults. Add a plugin here, its client half
// in `src/start.auth-client.ts`, and any tables or fields it needs in
// `src/db/schema.ts`; then `db:generate` and `db:migrate`.
export const auth = createAuth();
