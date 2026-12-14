/**
 * Type-safe event signaling framework for React.
 *
 * 1. Define your event map.
 * 2. Create a bus with `createEventBus<EventMap>()`.
 * 3. Fire events with `bus.emit('eventName', payload)`.
 * 4. Subscribe in components with `useEvent(bus, 'eventName', handler)`.
 *
 * A bus belongs to the subject its events are about, in
 * `src/shared/<subject>/event-bus.ts`, so neither module owns the contract. The
 * module where something happens announces it and holds nothing of the result;
 * the module that renders the result listens and keeps it in its own store.
 *
 * @example
 * // src/shared/<subject>/event-bus.ts
 * export const bus = createEventBus<SubjectEvents>();
 *
 * // The module where it happens.
 * bus.emit("thing:done", { id, at: new Date() });
 *
 * // The module that shows it — at module scope, so it hears every event.
 * bus.on("thing:done", recordThing);
 *
 * @example
 * // A bus that keeps the last payload of each event, for a listener that
 * // arrives after the event has fired and asks to hear it.
 * export const bus = createEventBus<SubjectEvents>({ replay: 1 });
 * useEvent(bus, "thing:done", showThing, { replay: true });
 */

import { Result } from "evercatch";
import { useEffect, useRef } from "react";
import { AppError } from "../error/error";

// Map of event name -> payload type. Use `undefined` for events with no payload.
export type EventMap = Record<string, unknown>;

type Listener<TPayload> = (payload: TPayload) => void;

export interface EventBusOptions {
  /**
   * How many of each event's most recent payloads the bus keeps for listeners
   * that subscribe with `{ replay: true }`. Defaults to 0, keeping none. Kept
   * in the browser only: on the server a bus is shared by every request.
   */
  replay?: number;
}

export interface SubscribeOptions {
  /**
   * Hand the listener the payloads the bus kept, oldest first, as it
   * subscribes. Opt-in because a component resubscribes each time it mounts,
   * and would otherwise hear the same event again every time.
   */
  replay?: boolean;
}

export interface EventBus<T extends EventMap> {
  emit: <TKey extends keyof T>(
    event: TKey,
    ...args: T[TKey] extends undefined ? [] : [payload: T[TKey]]
  ) => void;
  on: <TKey extends keyof T>(
    event: TKey,
    listener: Listener<T[TKey]>,
    options?: SubscribeOptions,
  ) => () => void;
  off: <TKey extends keyof T>(event: TKey, listener: Listener<T[TKey]>) => void;
  /**
   * Forget the payloads kept for replay — of one event, or of every event when
   * none is named — such as on sign-out, so the next user is not replayed the
   * last one's. Subscriptions are untouched.
   */
  clear: (event?: keyof T) => void;
}

export function createEventBus<T extends EventMap>({
  replay = 0,
}: EventBusOptions = {}): EventBus<T> {
  const listeners = new Map<keyof T, Set<Listener<any>>>();
  const history = new Map<keyof T, unknown[]>();

  function deliver(event: keyof T, listener: Listener<any>, payload: unknown) {
    Result.from(
      () => listener(payload),
      (e) =>
        AppError.fromInternal(e, AppError.Type.TECHNICAL, {
          description: "Handling an event",
          context: { event: String(event) },
        }),
    );
  }

  function remember(event: keyof T, payload: unknown) {
    if (replay <= 0 || typeof window === "undefined") return;
    const kept = history.get(event) ?? [];
    kept.push(payload);
    if (kept.length > replay) kept.splice(0, kept.length - replay);
    history.set(event, kept);
  }

  return {
    emit(event, ...args) {
      const payload = args[0];
      // Kept before delivery, so a listener subscribing in response to this
      // event with `replay` still hears it. The listeners are copied so that
      // listener is not also reached by this loop, which a live `Set` would
      // do, and hear the event twice.
      remember(event, payload);
      [...(listeners.get(event) ?? [])].forEach((listener) =>
        deliver(event, listener, payload),
      );
    },
    on(event, listener, { replay: wantsReplay = false } = {}) {
      if (!listeners.has(event)) listeners.set(event, new Set());
      const subscribed = listeners.get(event)!;
      // A listener already subscribed has heard these, and adding it again is
      // a no-op, so it must not hear them twice.
      if (wantsReplay && !subscribed.has(listener)) {
        // A copy: a listener that emits the same event would otherwise grow
        // the list it is being replayed from.
        [...(history.get(event) ?? [])].forEach((payload) =>
          deliver(event, listener, payload),
        );
      }
      subscribed.add(listener);
      return () => listeners.get(event)?.delete(listener);
    },
    off(event, listener) {
      listeners.get(event)?.delete(listener);
    },
    clear(event) {
      if (event === undefined) history.clear();
      else history.delete(event);
    },
  };
}

/**
 * Subscribe to an event on a bus for the lifetime of the component.
 * The handler is stored in a ref so you don't need to memoize it yourself,
 * and the subscription is re-created only if `bus`, `event` or `replay` change.
 *
 * With `{ replay: true }` the handler hears the payloads the bus kept each time
 * the subscription is created — on every mount, twice in development under
 * `StrictMode` — so it has to be safe to hear the same event more than once.
 */
export function useEvent<T extends EventMap, TKey extends keyof T>(
  bus: EventBus<T>,
  event: TKey,
  handler: Listener<T[TKey]>,
  { replay = false }: SubscribeOptions = {},
): void {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    const listener: Listener<T[TKey]> = (payload) =>
      handlerRef.current(payload);
    return bus.on(event, listener, { replay });
  }, [bus, event, replay]);
}
