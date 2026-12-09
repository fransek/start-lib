import { describe, expect, it } from "vitest";
import { fulfilled, mapTracked, rejected, track } from "./promises";

describe("track", () => {
  it("marks a pending promise and records its value once it settles", async () => {
    const p = track(Promise.resolve(1));
    expect(p.status).toBe("pending");
    await p;
    expect(p.status).toBe("fulfilled");
    expect(p.value).toBe(1);
  });

  it("returns an already-tracked promise unchanged", () => {
    const p = fulfilled(1);
    expect(track(p)).toBe(p);
  });
});

describe("mapTracked", () => {
  it("maps a fulfilled promise synchronously", () => {
    const mapped = mapTracked(fulfilled(2), (n) => n * 2);
    expect(mapped.status).toBe("fulfilled");
    expect(mapped.value).toBe(4);
  });

  it("carries a rejection over synchronously", () => {
    const error = new Error("nope");
    const mapped = mapTracked(rejected<number>(error), (n) => n * 2);
    expect(mapped.status).toBe("rejected");
    expect(mapped.reason).toBe(error);
  });

  it("turns a throwing mapper into a rejection", () => {
    const mapped = mapTracked(fulfilled(1), () => {
      throw new Error("boom");
    });
    expect(mapped.status).toBe("rejected");
  });
});
