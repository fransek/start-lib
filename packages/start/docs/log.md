# Logging

`@fransek/start/log`

Structured logging to the console. On the server each entry is one JSON line
carrying the request's `requestId` and Vercel's `vercelId`, which Vercel's
runtime logs and any log drain can search by field. In the browser it is a
plain `console` call, which devtools shows better than JSON.

## Usage

```ts
import { log } from "@fransek/start/log";

log.info("Invoice sent", { invoiceId, amount });
```

`log.debug`, `log.info`, `log.warn` and `log.error` each take a message and
optional fields:

```json
{
  "level": "info",
  "message": "Invoice sent",
  "requestId": "…",
  "vercelId": "…",
  "invoiceId": "inv_1",
  "amount": 100
}
```

An `Error` in the fields is written with its name, message, stack and cause,
and a `bigint` as a string. Fields that cannot be serialized (a circular
object, most likely) are dropped rather than failing the log call.

An `AppError` logs itself, so `log` is for what is worth recording without
being a failure. Keep personal data out of the fields: they go wherever the
deployment's logs go.
