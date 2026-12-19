# Redis

`@fransek/start/redis/server`

An optional [Upstash Redis](https://upstash.com) client. Server-only.

## Turning it on

Install `@upstash/redis` and set `UPSTASH_REDIS_REST_URL` and
`UPSTASH_REDIS_REST_TOKEN`, or connect Upstash through the Vercel Marketplace,
whose `KV_REST_API_URL` and `KV_REST_API_TOKEN` are read as the same pair.

With it configured, [auth](auth.md) keeps its rate limits, verification tokens
and a cache of sessions there, and `allowOncePer` throttles across instances.
Without it, each of those counts in memory, which on Vercel means per warm
instance.

## Usage

```ts
import { redis } from "@fransek/start/redis/server";

if (redis) {
  await redis.set("greeting", "hello", { ex: 60 });
}
```

`redis` is the client, or `undefined` when the variables are not set. Check it
rather than assume a store every instance shares.
