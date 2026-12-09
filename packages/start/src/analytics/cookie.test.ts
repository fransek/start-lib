import { beforeEach, describe, expect, it, vi } from "vitest";
import { getRequestContext } from "../request/context";
import { fakeRequestContext } from "../request/testing";
import { POSTHOG_KEY } from "./config";
import type * as cookieModule from "./cookie";
import type * as utilsModule from "./utils";

vi.mock("../request/context", () => ({ getRequestContext: vi.fn() }));

// The one thing these tests must not reach: it is the far end of the loop being
// guarded against.
vi.mock("./client", () => ({
  phServerClient: {
    // `waitUntil` insists on a promise.
    captureExceptionImmediate: vi.fn(() => Promise.resolve()),
  },
}));

const { phServerClient } = await import("./client");
const mockedCapture = vi.mocked(phServerClient.captureExceptionImmediate);

// The real `captureAppError`, not the stub from vitest.setup.ts: these tests are
// about what happens when `AppError` reports itself from here.
vi.mock("./utils", async (importOriginal) => ({
  ...(await importOriginal<typeof utilsModule>()),
}));

const { distinctIdFromRequest } =
  await vi.importActual<typeof cookieModule>("./cookie");
const { getDistinctId } = await import("./distinct-id");

function requestWithCookie(value?: string) {
  const name = `ph_${POSTHOG_KEY}_posthog`;
  return new Request("http://localhost/", {
    headers: value
      ? { cookie: `other=1; ${name}=${encodeURIComponent(value)}` }
      : {},
  });
}

// Wired as `createRequestContext` wires it, so that a failure reporting itself
// asks this same context for the id.
function visit(cookie?: string) {
  const request = requestWithCookie(cookie);
  vi.mocked(getRequestContext).mockReturnValue(
    fakeRequestContext({
      distinctId: () => distinctIdFromRequest(request),
    }),
  );
}

beforeEach(() => {
  mockedCapture.mockClear();
});

describe("getDistinctId", () => {
  it("returns the distinct id from the cookie", () => {
    visit(JSON.stringify({ distinct_id: "abc" }));

    expect(getDistinctId()).toBe("abc");
  });

  it("returns undefined when there is no cookie, without reporting it", () => {
    // An anonymous visitor, not a failure: reporting it logged a warning and
    // sent an exception to PostHog on every cookieless request.
    visit();

    expect(getDistinctId()).toBeUndefined();
    expect(distinctIdFromRequest(requestWithCookie())).toBeUndefined();
    expect(mockedCapture).not.toHaveBeenCalled();
  });

  it("returns undefined outside a request", () => {
    vi.mocked(getRequestContext).mockReturnValue(undefined);

    expect(getDistinctId()).toBeUndefined();
  });

  it("returns undefined for a cookie that is not JSON, without recursing", () => {
    // The failure path constructs an AppError, which reports itself, which asks
    // for the distinct id — back into here. Unguarded, this overflowed the stack
    // and made every such request a 500.
    visit("not json");

    expect(() => getDistinctId()).not.toThrow();
    expect(getDistinctId()).toBeUndefined();
  });

  it("reports the failure, without a distinct id of its own", () => {
    visit("not json");

    getDistinctId();

    // Reported, not silenced: the recursion breaks by dropping the id instead.
    expect(mockedCapture).toHaveBeenCalledTimes(1);
    expect(mockedCapture.mock.calls[0][1]).toBeUndefined();
  });
});

describe("distinctIdFromRequest", () => {
  it("reports a cookie without a distinct_id as a SERVICE error", () => {
    const id = distinctIdFromRequest(
      requestWithCookie(JSON.stringify({ other: 1 })),
    );

    expect(id).toBeUndefined();
    expect(mockedCapture).toHaveBeenCalledTimes(1);
    expect(mockedCapture.mock.calls[0][2]).toMatchObject({ type: "SERVICE" });
  });
});
