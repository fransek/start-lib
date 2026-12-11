import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const HOST = "https://neon.new";
const REFERRER = "npm:@fransek/start";
// How long neon.new keeps a database nobody has claimed.
const LIFETIME_MS = 72 * 60 * 60 * 1000;

export interface ClaimableDatabase {
  /** The pooled connection string, the one an application should use. */
  url: string;
  /** Where to move the database into a Neon account, which keeps it. */
  claimUrl: string;
  expiresAt: Date;
}

/**
 * Creates a Postgres database on Neon that needs no account: it is deleted
 * after 72 hours unless claimed at `claimUrl`. It arrives empty.
 *
 * This is the API `neon-new` and `vite-plugin-neon-new` called before they
 * were deprecated in favour of the Neon CLI, whose `claim create` signs the
 * directory into a Neon project rather than handing back a connection string.
 */
export async function createClaimableDatabase(
  fetcher: typeof fetch = fetch,
): Promise<ClaimableDatabase> {
  const id = randomUUID();
  const endpoint = `${HOST}/api/v1/database/${id}`;
  const signal = AbortSignal.timeout(30_000);

  const created = await fetcher(
    `${endpoint}?referrer=${encodeURIComponent(REFERRER)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enable_logical_replication: false }),
      signal,
    },
  );
  if (!created.ok) {
    throw new Error(`neon.new answered ${created.status} creating a database`);
  }
  const response = await fetcher(endpoint, { signal });
  if (!response.ok) {
    throw new Error(`neon.new answered ${response.status} reading a database`);
  }
  const { connection_string } = (await response.json()) as {
    connection_string?: string;
  };
  if (!connection_string) {
    throw new Error("neon.new returned no connection string");
  }

  return {
    url: pooled(connection_string),
    claimUrl: `${HOST}/database/${id}`,
    expiresAt: new Date(Date.now() + LIFETIME_MS),
  };
}

// The pooler takes the many short-lived connections a dev server and
// serverless functions open; Neon names its host with a `-pooler` suffix on
// the endpoint id.
function pooled(connectionString: string) {
  const url = new URL(connectionString);
  if (!url.hostname.includes("-pooler.")) {
    const [endpoint, ...rest] = url.hostname.split(".");
    url.hostname = [`${endpoint}-pooler`, ...rest].join(".");
  }
  return url.toString();
}

/**
 * Writes `DATABASE_URL` to a `.env` file, with a comment saying where to claim
 * the database. A blank `DATABASE_URL=` already there (one copied from
 * `.env.example`) is filled in rather than followed by a second one, which
 * would leave the file saying two things.
 */
export function writeDatabaseUrl(file: string, database: ClaimableDatabase) {
  const content = existsSync(file) ? readFileSync(file, "utf8") : "";
  const lines = [
    `# A claimable Neon database, deleted ${database.expiresAt.toUTCString()} unless claimed at`,
    `# ${database.claimUrl}`,
    `DATABASE_URL=${database.url}`,
  ].join("\n");

  const blank = /^[ \t]*DATABASE_URL[ \t]*=[ \t]*(?:""|'')?[ \t]*$/m;
  const next = blank.test(content)
    ? content.replace(blank, () => lines)
    : `${content}${content && !content.endsWith("\n") ? "\n" : ""}${lines}\n`;
  writeFileSync(file, next);
}
