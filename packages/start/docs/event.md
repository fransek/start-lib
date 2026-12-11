# Events

`@fransek/start/event`

A typed event bus, for two modules that must not import each other. The module
where something happens announces it and holds nothing of the result; the
module that shows the result listens and keeps it in its own state.

## Usage

Put the bus with the subject its events are about, outside either module:

```ts
// src/shared/posts/event-bus.ts
import { createEventBus } from "@fransek/start/event";

type PostEvents = {
  "post:created": { id: string; at: Date };
  "posts:cleared": undefined;
};

export const postBus = createEventBus<PostEvents>();
```

```ts
// The module where it happens.
postBus.emit("post:created", { id, at: new Date() });
postBus.emit("posts:cleared");
```

```tsx
// The module that shows it.
import { useEvent } from "@fransek/start/event";

useEvent(postBus, "post:created", (post) => addToTimeline(post));
```

## API

`createEventBus<EventMap>(options?)` returns a bus:

- `emit(event, payload)`: delivers to every listener. An event typed
  `undefined` takes no payload.
- `on(event, listener, { replay? })`: subscribes, returning the unsubscribe.
- `off(event, listener)`.
- `clear(event?)`: forgets the payloads kept for replay, of one event or all,
  say on sign-out.

A listener that throws does not stop the others: the error is reported as a
`TECHNICAL` `AppError`.

`useEvent(bus, event, handler, { replay? })` subscribes for the lifetime of a
component. The handler is kept in a ref, so it need not be memoized.

### Replay

`createEventBus({ replay: n })` keeps each event's last `n` payloads, and a
listener that subscribes with `{ replay: true }` hears them first, oldest
first, for a listener that arrives after the event. Payloads are kept in the
browser only, since on the server a bus is shared by every request.

`useEvent` replays each time it subscribes: on every mount, and twice in
development under `StrictMode`. A handler with `replay` has to be safe to hear
the same event more than once.
