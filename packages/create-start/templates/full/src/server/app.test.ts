import { describe, expect, it } from "vitest";
import { app } from "./app";

describe("the API", () => {
  it("answers an unknown path with 404", async () => {
    const response = await app.request("/api/missing");

    expect(response.status).toBe(404);
  });
});
