import { expect, test } from "@playwright/test";

test("answers the health check", async ({ request }) => {
  const response = await request.get("/api/health");

  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toBe("no-store");
});

test("refuses an oversized request body", async ({ request }) => {
  const response = await request.post("/api/todos", {
    data: { title: "x".repeat(128 * 1024) },
  });

  expect(response.status()).toBe(413);
});
