import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { limitBody } from "./body-limit";

const app = new Hono()
  .use(limitBody({ maxSize: 16 }))
  .post("/", async (c) => c.text(await c.req.text()))
  .delete("/", (c) => c.text("deleted"));

describe("limitBody", () => {
  it("passes a body within the limit", async () => {
    const res = await app.request("/", { method: "POST", body: "small" });

    expect(res.status).toBe(200);
    expect(await res.text()).toBe("small");
  });

  it("refuses a body over the limit with a 413 and an error id", async () => {
    const res = await app.request("/", {
      method: "POST",
      body: "x".repeat(17),
      headers: { "content-length": "17" },
    });

    expect(res.status).toBe(413);
    expect(res.headers.get("x-error-id")).toEqual(expect.any(String));
    expect(await res.json()).toMatchObject({ type: "PAYLOAD_TOO_LARGE" });
  });

  it("lets a request without a body through untouched", async () => {
    const res = await app.request("/", { method: "DELETE" });

    expect(res.status).toBe(200);
    expect(await res.text()).toBe("deleted");
  });
});
