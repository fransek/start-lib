import type { Redis } from "@upstash/redis";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { redisSecondaryStorage } from "./secondary-storage";

const exec = vi.fn();
const multi = { incr: vi.fn(), expire: vi.fn(), exec };
multi.incr.mockReturnValue(multi);
multi.expire.mockReturnValue(multi);

const client = {
  get: vi.fn(),
  getdel: vi.fn(),
  set: vi.fn(),
  del: vi.fn(),
  multi: vi.fn(() => multi),
};

const storage = redisSecondaryStorage(client as unknown as Redis);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("redisSecondaryStorage", () => {
  it("reads and consumes keys under its prefix", async () => {
    client.get.mockResolvedValue("v");
    client.getdel.mockResolvedValue("t");

    await expect(storage.get("session")).resolves.toBe("v");
    await expect(storage.getAndDelete("token")).resolves.toBe("t");
    expect(client.get).toHaveBeenCalledWith("better-auth:session");
    expect(client.getdel).toHaveBeenCalledWith("better-auth:token");
  });

  it("stores with an expiry when given a TTL, and without one otherwise", async () => {
    await storage.set("a", "1", 60);
    await storage.set("b", "2");

    expect(client.set).toHaveBeenCalledWith("better-auth:a", "1", { ex: 60 });
    expect(client.set).toHaveBeenCalledWith("better-auth:b", "2");
  });

  it("deletes rather than stores forever when the TTL has run out", async () => {
    await storage.set("a", "1", 0);

    expect(client.set).not.toHaveBeenCalled();
    expect(client.del).toHaveBeenCalledWith("better-auth:a");
  });

  it("increments and starts the window only on the first hit", async () => {
    exec.mockResolvedValue([3, 0]);

    await expect(storage.increment("rate", 10)).resolves.toBe(3);
    expect(multi.incr).toHaveBeenCalledWith("better-auth:rate");
    expect(multi.expire).toHaveBeenCalledWith("better-auth:rate", 10, "NX");
  });

  it("refuses an increment without a positive whole-second TTL", async () => {
    await expect(storage.increment("rate", 0)).rejects.toThrow(TypeError);
    await expect(storage.increment("rate", 1.5)).rejects.toThrow(TypeError);
    expect(client.multi).not.toHaveBeenCalled();
  });

  it("deletes keys under its prefix", async () => {
    await storage.delete("session");

    expect(client.del).toHaveBeenCalledWith("better-auth:session");
  });
});
