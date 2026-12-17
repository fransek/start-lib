import { describe, expect, it } from "vitest";
import { reviveSession, serializeSession } from "./dates";

describe("serializeSession", () => {
  it("survives JSON with its dates still dates", () => {
    const user = {
      id: "user-1",
      role: "admin",
      banExpires: new Date("2027-01-01T00:00:00.000Z"),
      banReason: null,
    };

    const sent = JSON.parse(JSON.stringify(serializeSession(user)));

    expect(sent.user.banExpires).toBeTypeOf("string");
    expect(reviveSession(sent)).toEqual(user);
  });

  // A field named as a date that arrives as anything else is left alone,
  // rather than becoming an Invalid Date.
  it("revives only strings", () => {
    expect(
      reviveSession({ user: { banExpires: null }, dates: ["banExpires"] }),
    ).toEqual({ banExpires: null });
  });
});
