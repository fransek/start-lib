import { getSession } from "./loader";

/**
 * Root route options that keep the session in router context.
 *
 * Spread this into the root route and the session is available to every
 * `beforeLoad`, loader and component through `context.session`.
 */
export const sessionRoute = {
  beforeLoad: async () => ({ session: await getSession() }),
};
