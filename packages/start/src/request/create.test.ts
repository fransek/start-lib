import { Result } from "evercatch";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { sessionFromRequest } from "../auth/session";
import { createRequestContext } from "./create";

vi.mock("../auth/session", () => ({ sessionFromRequest: vi.fn() }));

const fetchApi = vi.fn();

function context(headers: Record<string, string> = {}) {
  return createRequestContext(
    new Request("http://localhost/about", { headers }),
    { fetchApi },
  );
}

beforeEach(() => {
  vi.mocked(sessionFromRequest).mockResolvedValue(Result.ok(null));
});

describe("createRequestContext", () => {
  it("gives every request its own id and nonce", () => {
    const one = context();
    const two = context();

    expect(one.requestId).not.toBe(two.requestId);
    expect(one.nonce).not.toBe(two.nonce);
  });

  it("carries Vercel's id when the request has one", () => {
    expect(context({ "x-vercel-id": "arn1::abc" }).vercelId).toBe("arn1::abc");
    expect(context().vercelId).toBeUndefined();
  });

  it("does not look the session up until it is asked for", () => {
    context();

    expect(sessionFromRequest).not.toHaveBeenCalled();
  });

  it("looks the session up once however often it is asked for", async () => {
    const ctx = context();

    const first = ctx.session();
    expect(ctx.session()).toBe(first);
    await first;

    expect(sessionFromRequest).toHaveBeenCalledTimes(1);
  });

  it("derives the origin from the forwarded host and proto", () => {
    const ctx = context({
      "x-forwarded-host": "app.example.com",
      "x-forwarded-proto": "https",
    });

    expect(ctx.origin()).toBe("https://app.example.com");
  });

  // `once` is what makes these cheap, and a context copied by TanStack has to
  // keep the same functions: a getter would have run during the copy.
  it("survives a shallow copy without running anything", () => {
    const ctx = context();

    const copy = { ...ctx };

    expect(sessionFromRequest).not.toHaveBeenCalled();
    expect(copy.session).toBe(ctx.session);
  });
});
