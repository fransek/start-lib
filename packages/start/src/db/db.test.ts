import { DrizzleQueryError } from "drizzle-orm/errors";
import { describe, expect, it } from "vitest";
import { runQuery } from "./db";

describe("runQuery", () => {
  it("keeps a failed query's parameters out of the error", async () => {
    const driverError = new Error("value too long for type character varying");
    const failure = new DrizzleQueryError(
      "insert into posts (content, author_id) values ($1, $2)",
      ["my private post", "user-1"],
      driverError,
    );

    const [error] = await runQuery("Creating post", Promise.reject(failure), {
      authorId: "user-1",
    });

    expect(error?.type).toBe("DATABASE");
    expect(error?.message).toBe(driverError.message);
    expect(error?.cause).toBe(driverError);
    expect(error?.context).toEqual({
      authorId: "user-1",
      query: "insert into posts (content, author_id) values ($1, $2)",
    });
    expect(JSON.stringify(error)).not.toContain("my private post");
  });

  it("wraps any other failure as it is", async () => {
    const failure = new Error("connection refused");

    const [error] = await runQuery("Getting posts", Promise.reject(failure));

    expect(error?.message).toBe("connection refused");
    expect(error?.cause).toBe(failure);
  });

  it("reports a broken unique constraint as a CONFLICT", async () => {
    const driverError = Object.assign(
      new Error('duplicate key value violates unique constraint "user_email"'),
      { code: "23505" },
    );
    const failure = new DrizzleQueryError(
      "insert into users (email) values ($1)",
      ["someone@example.com"],
      driverError,
    );

    const [error] = await runQuery("Creating user", Promise.reject(failure));

    expect(error?.type).toBe("CONFLICT");
    expect(error?.cause).toBe(driverError);
  });

  it("keeps any other driver error a DATABASE error", async () => {
    const driverError = Object.assign(new Error("deadlock detected"), {
      code: "40P01",
    });

    const [error] = await runQuery(
      "Updating user",
      Promise.reject(
        new DrizzleQueryError("update users set name = $1", ["x"], driverError),
      ),
    );

    expect(error?.type).toBe("DATABASE");
  });
});
