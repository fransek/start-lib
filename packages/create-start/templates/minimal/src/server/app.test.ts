import { describe, expect, it } from "vitest";
import { app } from "./app";

describe("GET /api/greeting", () => {
  it("greets the name it is given", async () => {
    const response = await app.request("/api/greeting?name=Ada");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ greeting: "Hello, Ada!" });
  });

  it("fails for the name error", async () => {
    const response = await app.request("/api/greeting?name=error");

    expect(response.status).toBe(403);
  });

  it("rejects a missing name", async () => {
    const response = await app.request("/api/greeting");

    expect(response.status).toBe(400);
  });
});
