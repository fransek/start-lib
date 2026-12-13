import { sql } from "drizzle-orm";
import { Hono } from "hono";
import { ERROR_ID_HEADER } from "../api/headers";
import { db, runQuery } from "./db";

/**
 * For uptime monitors and post-deploy checks: 200 when the process can reach
 * the database, 503 when it cannot. It reports no versions or error details,
 * since anyone can call it.
 *
 * Mount it before `analyticsMiddleware`, which Hono runs only for routes
 * registered after it: a monitor polling every minute would otherwise be most
 * of the `api_request` events. A failed check still reports itself, through
 * the `DATABASE` error it raises.
 *
 * @example
 * app.route("/health", healthController).use(analyticsMiddleware)
 */
export const healthController = new Hono().get("/", async (c) => {
  // A monitor reading a cached 200 would miss the outage it exists to catch.
  c.header("Cache-Control", "no-store");

  const [error] = await runQuery("Checking health", db.execute(sql`select 1`));

  if (error) {
    c.header(ERROR_ID_HEADER, error.id);
    return c.json({ status: "error", database: "unreachable" } as const, 503);
  }

  return c.json({ status: "ok", database: "ok" } as const, 200);
});
