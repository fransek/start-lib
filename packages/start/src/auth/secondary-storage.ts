import type { Redis } from "@upstash/redis";
import type { SecondaryStorage } from "better-auth";

const PREFIX = "better-auth:";

function prefix(key: string) {
  return PREFIX + key;
}

/** Better Auth's secondary storage on Redis, its keys under `better-auth:`. */
export function redisSecondaryStorage(client: Redis): SecondaryStorage {
  return {
    get(key) {
      return client.get(prefix(key));
    },

    getAndDelete(key) {
      return client.getdel(prefix(key));
    },

    async increment(key, ttl) {
      if (!Number.isInteger(ttl) || ttl <= 0) {
        throw new TypeError("Redis increment TTL must be a positive integer");
      }

      // NX so the window starts at the first hit; each later hit extending it
      // would keep a steady trickle of requests limited forever.
      const [value] = await client
        .multi()
        .incr(prefix(key))
        .expire(prefix(key), ttl, "NX")
        .exec();

      return value;
    },

    async set(key, value, ttl) {
      if (ttl === undefined) {
        await client.set(prefix(key), value);
      } else if (ttl > 0) {
        await client.set(prefix(key), value, { ex: ttl });
      } else {
        // Better Auth clamps a TTL that has already run out to 0, which Redis
        // would otherwise read as "never expires".
        await client.del(prefix(key));
      }
    },

    async delete(key) {
      await client.del(prefix(key));
    },
  };
}
