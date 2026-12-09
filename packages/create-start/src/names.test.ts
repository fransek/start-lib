import { describe, expect, it } from "vitest";
import { toDisplayName, toPackageName, validatePackageName } from "./names";

describe("toPackageName", () => {
  it("uses the last segment of the path", () => {
    expect(toPackageName("/home/me/projects/my-app")).toBe("my-app");
    expect(toPackageName("apps/web/")).toBe("web");
  });

  it("lowercases and replaces what npm rejects", () => {
    expect(toPackageName("My Cool App!")).toBe("my-cool-app");
  });

  it("falls back when nothing usable is left", () => {
    expect(toPackageName("___")).toBe("start-app");
  });
});

describe("toDisplayName", () => {
  it("turns separators into spaces and capitalizes the first word", () => {
    expect(toDisplayName("my-cool_app")).toBe("My cool app");
  });
});

describe("validatePackageName", () => {
  it("accepts valid names", () => {
    expect(validatePackageName("my-app")).toBeUndefined();
    expect(validatePackageName("@me/my-app")).toBeUndefined();
  });

  it("rejects invalid ones", () => {
    expect(validatePackageName("")).toBeDefined();
    expect(validatePackageName("My-App")).toBeDefined();
    expect(validatePackageName(".app")).toBeDefined();
  });
});
