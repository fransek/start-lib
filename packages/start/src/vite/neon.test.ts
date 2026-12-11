import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ClaimableDatabase } from "./neon";
import { createClaimableDatabase, writeDatabaseUrl } from "./neon";

// Enough of dotenv for these files: the last assignment to a key wins.
const parse = (content: string) =>
  Object.fromEntries(
    content
      .split("\n")
      .filter((line) => /^\w+=/.test(line))
      .map((line) => [
        line.slice(0, line.indexOf("=")),
        line.slice(line.indexOf("=") + 1),
      ]),
  );

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

describe("createClaimableDatabase", () => {
  it("creates a database and answers its pooled URL and claim link", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({}))
      .mockResolvedValueOnce(
        json({
          connection_string:
            "postgresql://u:p@ep-cool-1.eu-central-1.aws.neon.tech/neondb?sslmode=require",
        }),
      );

    const database = await createClaimableDatabase(fetcher);

    const [create, init] = fetcher.mock.calls[0];
    const id = /\/database\/([\w-]+)\?/.exec(String(create))?.[1];
    expect(init?.method).toBe("POST");
    expect(String(create)).toContain("referrer=npm%3A%40fransek%2Fstart");
    expect(String(fetcher.mock.calls[1][0])).toBe(
      `https://neon.new/api/v1/database/${id}`,
    );
    expect(database.url).toBe(
      "postgresql://u:p@ep-cool-1-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require",
    );
    expect(database.claimUrl).toBe(`https://neon.new/database/${id}`);
  });

  it("keeps a URL that is already pooled", async () => {
    const url = "postgresql://u:p@ep-cool-1-pooler.aws.neon.tech/neondb";
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({}))
      .mockResolvedValueOnce(json({ connection_string: url }));

    expect((await createClaimableDatabase(fetcher)).url).toBe(url);
  });

  it("fails when neon.new refuses", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(json({}, 429));

    await expect(createClaimableDatabase(fetcher)).rejects.toThrow("429");
  });
});

describe("writeDatabaseUrl", () => {
  let dir: string;
  let file: string;
  const database: ClaimableDatabase = {
    url: "postgresql://u:p$1@ep-1-pooler.aws.neon.tech/neondb",
    claimUrl: "https://neon.new/database/abc",
    expiresAt: new Date("2026-12-14T12:00:00Z"),
  };

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), "start-neon-"));
    file = path.join(dir, ".env.local");
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it("creates the file", () => {
    writeDatabaseUrl(file, database);

    const content = readFileSync(file, "utf8");
    expect(parse(content).DATABASE_URL).toBe(database.url);
    expect(content).toContain(database.claimUrl);
  });

  it("fills in a blank DATABASE_URL in place", () => {
    writeFileSync(file, "# Postgres\nDATABASE_URL=\nOTHER=1\n");

    writeDatabaseUrl(file, database);

    const content = readFileSync(file, "utf8");
    expect(content.match(/DATABASE_URL=/g)).toHaveLength(1);
    expect(parse(content)).toEqual({ DATABASE_URL: database.url, OTHER: "1" });
  });

  it("appends after other variables", () => {
    writeFileSync(file, "OTHER=1");

    writeDatabaseUrl(file, database);

    expect(parse(readFileSync(file, "utf8"))).toEqual({
      OTHER: "1",
      DATABASE_URL: database.url,
    });
  });
});
