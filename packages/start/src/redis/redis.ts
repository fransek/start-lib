import { Redis } from "@upstash/redis";
import { serverEnv } from "../env/server";

/**
 * The Upstash Redis client, or undefined when neither the UPSTASH_* variables
 * nor the Vercel Marketplace's KV_REST_API_* are set — check it rather than assuming a store every instance shares.
 */
export const redis =
  serverEnv.UPSTASH_REDIS_REST_URL && serverEnv.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: serverEnv.UPSTASH_REDIS_REST_URL,
        token: serverEnv.UPSTASH_REDIS_REST_TOKEN,
      })
    : undefined;
