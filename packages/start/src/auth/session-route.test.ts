import { beforeEach, describe, expect, it, vi } from "vitest";
import { getSession } from "./loader";
import { sessionRoute } from "./session-route";

vi.mock("./loader", () => ({ getSession: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("sessionRoute", () => {
  it("puts the resolved session in route context", async () => {
    const user = { id: "u1", name: "Ada", email: "ada@example.com" };
    vi.mocked(getSession).mockResolvedValue(user);

    await expect(sessionRoute.beforeLoad()).resolves.toEqual({ session: user });
  });
});
