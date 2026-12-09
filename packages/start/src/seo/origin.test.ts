import { describe, expect, it } from "vitest";
import { originFromRequest } from "./origin";

function request(url: string, headers: Record<string, string> = {}) {
  return new Request(url, { headers });
}

describe("originFromRequest", () => {
  it("is the request URL's origin without forwarded headers", () => {
    expect(originFromRequest(request("http://localhost:3000/about"))).toBe(
      "http://localhost:3000",
    );
  });

  it("takes the first forwarded host and proto", () => {
    const origin = originFromRequest(
      request("http://localhost:3000/about", {
        "x-forwarded-host": "app.example.com, proxy.internal",
        "x-forwarded-proto": "https, http",
      }),
    );

    expect(origin).toBe("https://app.example.com");
  });

  it("keeps a port the forwarded host names", () => {
    const origin = originFromRequest(
      request("http://localhost:3000/", {
        "x-forwarded-host": "example.com:8443",
      }),
    );

    expect(origin).toBe("http://example.com:8443");
  });
});
