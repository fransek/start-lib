import { describe, expect, it } from "vitest";
import { maskUrl } from "./url";

describe("maskUrl", () => {
  it("masks every query value and keeps the keys", () => {
    expect(
      maskUrl("https://example.com/en/reset-password?token=abc&page=2&page=3"),
    ).toBe(
      "https://example.com/en/reset-password?token=<MASKED>&page=<MASKED>&page=<MASKED>",
    );
  });

  it("drops credentials and the fragment", () => {
    expect(maskUrl("https://user:secret@example.com/a?b=c#d")).toBe(
      "https://example.com/a?b=<MASKED>",
    );
  });

  it("leaves a URL without a query as it is", () => {
    expect(maskUrl(new URL("https://example.com/api/feed"))).toBe(
      "https://example.com/api/feed",
    );
  });
});
