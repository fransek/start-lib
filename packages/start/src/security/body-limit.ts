import type { MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { payloadTooLargeHandler } from "../error/handlers";

/**
 * Hono's `bodyLimit`, answering an oversized body with a `PAYLOAD_TOO_LARGE`
 * error (413). Use it rather than `bodyLimit` itself, which turns every
 * bodyless `DELETE` into a 500 on the Node server (see below).
 *
 * The default of 64 KB is far above anything a JSON API usually accepts, and
 * far below what it would take to tie up a function parsing it. Mount it
 * before Better Auth's handler so its endpoints are covered too.
 */
export function limitBody({
  maxSize = 64 * 1024,
}: { maxSize?: number } = {}): MiddlewareHandler {
  const limit = bodyLimit({ maxSize, onError: payloadTooLargeHandler });

  return (c, next) => {
    // Without a `content-length` the limiter rebuilds the request around a
    // counting stream, and that `new Request` throws on the Node server's
    // request object. HTTP/1.1 has no third way to send a body, so nothing
    // unmeasured gets past this.
    const { headers } = c.req.raw;
    const declaresBody =
      headers.has("content-length") || headers.has("transfer-encoding");
    return declaresBody ? limit(c, next) : next();
  };
}
