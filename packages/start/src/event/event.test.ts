import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { captureAppError } from "../analytics/utils";
import { AppError } from "../error/error";
import { createEventBus } from "./event";

type TestEvents = {
  greeted: { name: string };
  dismissed: undefined;
};

const bus = () => createEventBus<TestEvents>();

describe("emit", () => {
  it("hands the payload to every listener", () => {
    const first = vi.fn();
    const second = vi.fn();
    const events = bus();
    events.on("greeted", first);
    events.on("greeted", second);

    events.emit("greeted", { name: "Ada" });

    expect(first).toHaveBeenCalledWith({ name: "Ada" });
    expect(second).toHaveBeenCalledWith({ name: "Ada" });
  });

  it("leaves the listeners of other events alone", () => {
    const listener = vi.fn();
    const events = bus();
    events.on("dismissed", listener);

    events.emit("greeted", { name: "Ada" });

    expect(listener).not.toHaveBeenCalled();
  });

  it("does nothing when nobody is listening", () => {
    expect(() => bus().emit("dismissed")).not.toThrow();
  });
});

// The emitter announces something it has already done, so a listener it does
// not know about must not be able to fail it — the coupling the bus removes.
describe("a listener that throws", () => {
  const failing = () => {
    throw new Error("Listener failed");
  };

  it("does not fail the emitter", () => {
    const events = bus();
    events.on("greeted", failing);

    expect(() => events.emit("greeted", { name: "Ada" })).not.toThrow();
  });

  it("does not cost the other listeners their event", () => {
    const listener = vi.fn();
    const events = bus();
    events.on("greeted", failing);
    events.on("greeted", listener);

    events.emit("greeted", { name: "Ada" });

    expect(listener).toHaveBeenCalledWith({ name: "Ada" });
  });

  it("is reported, with the event it was handling", () => {
    const events = bus();
    events.on("greeted", failing);

    events.emit("greeted", { name: "Ada" });

    expect(captureAppError).toHaveBeenCalledOnce();
    expect(vi.mocked(captureAppError).mock.calls[0][0]).toMatchObject({
      type: AppError.Type.TECHNICAL,
      description: "Handling an event",
      context: { event: "greeted" },
    });
  });

  // Normalized further down, an error is already reported under its own id, and
  // reporting it again here would enter it twice under a second one.
  it("passes an AppError through rather than reporting it twice", () => {
    const appError = new AppError("Already reported", AppError.Type.DATABASE);
    vi.mocked(captureAppError).mockClear();
    const events = bus();
    events.on("greeted", () => {
      throw appError;
    });

    events.emit("greeted", { name: "Ada" });

    expect(captureAppError).not.toHaveBeenCalled();
  });
});

describe("on", () => {
  it("returns an unsubscribe that stops the listener", () => {
    const listener = vi.fn();
    const events = bus();
    const unsubscribe = events.on("greeted", listener);

    unsubscribe();
    events.emit("greeted", { name: "Ada" });

    expect(listener).not.toHaveBeenCalled();
  });

  it("subscribes a listener once, however many times it is added", () => {
    const listener = vi.fn();
    const events = bus();
    events.on("greeted", listener);
    events.on("greeted", listener);

    events.emit("greeted", { name: "Ada" });

    expect(listener).toHaveBeenCalledOnce();
  });
});

describe("off", () => {
  it("removes the listener it names", () => {
    const listener = vi.fn();
    const kept = vi.fn();
    const events = bus();
    events.on("greeted", listener);
    events.on("greeted", kept);

    events.off("greeted", listener);
    events.emit("greeted", { name: "Ada" });

    expect(listener).not.toHaveBeenCalled();
    expect(kept).toHaveBeenCalledOnce();
  });
});

describe("replay", () => {
  const replaying = (replay: number) => createEventBus<TestEvents>({ replay });

  beforeEach(() => {
    vi.stubGlobal("window", {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("hands a late listener the kept payloads, oldest first", () => {
    const listener = vi.fn();
    const events = replaying(2);
    events.emit("greeted", { name: "Ada" });
    events.emit("greeted", { name: "Grace" });

    events.on("greeted", listener, { replay: true });

    expect(listener.mock.calls).toEqual([
      [{ name: "Ada" }],
      [{ name: "Grace" }],
    ]);
  });

  it("keeps only as many payloads as it was asked to", () => {
    const listener = vi.fn();
    const events = replaying(1);
    events.emit("greeted", { name: "Ada" });
    events.emit("greeted", { name: "Grace" });

    events.on("greeted", listener, { replay: true });

    expect(listener.mock.calls).toEqual([[{ name: "Grace" }]]);
  });

  it("keeps each event's payloads apart", () => {
    const listener = vi.fn();
    const events = replaying(1);
    events.emit("greeted", { name: "Ada" });
    events.emit("dismissed");

    events.on("greeted", listener, { replay: true });

    expect(listener.mock.calls).toEqual([[{ name: "Ada" }]]);
  });

  it("replays nothing to a listener that did not ask for it", () => {
    const listener = vi.fn();
    const events = replaying(1);
    events.emit("greeted", { name: "Ada" });

    events.on("greeted", listener);

    expect(listener).not.toHaveBeenCalled();
  });

  it("keeps nothing by default", () => {
    const listener = vi.fn();
    const events = bus();
    events.emit("greeted", { name: "Ada" });

    events.on("greeted", listener, { replay: true });

    expect(listener).not.toHaveBeenCalled();
  });

  // A bus at module scope on the server is shared by every request, so a
  // payload kept there would be replayed to someone else's.
  it("keeps nothing on the server", () => {
    vi.stubGlobal("window", undefined);
    const listener = vi.fn();
    const events = replaying(1);
    events.emit("greeted", { name: "Ada" });

    events.on("greeted", listener, { replay: true });

    expect(listener).not.toHaveBeenCalled();
  });

  it("does not replay to a listener that is already subscribed", () => {
    const listener = vi.fn();
    const events = replaying(1);
    events.on("greeted", listener, { replay: true });
    events.emit("greeted", { name: "Ada" });

    events.on("greeted", listener, { replay: true });

    expect(listener).toHaveBeenCalledOnce();
  });

  it("goes on to deliver live events after the replay", () => {
    const listener = vi.fn();
    const events = replaying(1);
    events.emit("greeted", { name: "Ada" });

    events.on("greeted", listener, { replay: true });
    events.emit("greeted", { name: "Grace" });

    expect(listener.mock.calls).toEqual([
      [{ name: "Ada" }],
      [{ name: "Grace" }],
    ]);
  });

  it("replays an event, once, to a listener subscribed while it is delivered", () => {
    const late = vi.fn();
    const events = replaying(1);
    events.on("greeted", () => {
      events.on("greeted", late, { replay: true });
    });

    events.emit("greeted", { name: "Ada" });

    expect(late.mock.calls).toEqual([[{ name: "Ada" }]]);
  });

  it("does not let a throwing listener stop the replay", () => {
    const events = replaying(2);
    events.emit("greeted", { name: "Ada" });
    events.emit("greeted", { name: "Grace" });
    const listener = vi.fn(() => {
      throw new Error("Listener failed");
    });

    expect(() =>
      events.on("greeted", listener, { replay: true }),
    ).not.toThrow();
    expect(listener).toHaveBeenCalledTimes(2);
    expect(captureAppError).toHaveBeenCalledTimes(2);
  });
});

describe("clear", () => {
  const replaying = () => createEventBus<TestEvents>({ replay: 1 });

  beforeEach(() => {
    vi.stubGlobal("window", {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("forgets every event's kept payloads", () => {
    const greeted = vi.fn();
    const dismissed = vi.fn();
    const events = replaying();
    events.emit("greeted", { name: "Ada" });
    events.emit("dismissed");

    events.clear();
    events.on("greeted", greeted, { replay: true });
    events.on("dismissed", dismissed, { replay: true });

    expect(greeted).not.toHaveBeenCalled();
    expect(dismissed).not.toHaveBeenCalled();
  });

  it("forgets only the event it names", () => {
    const greeted = vi.fn();
    const dismissed = vi.fn();
    const events = replaying();
    events.emit("greeted", { name: "Ada" });
    events.emit("dismissed");

    events.clear("dismissed");
    events.on("greeted", greeted, { replay: true });
    events.on("dismissed", dismissed, { replay: true });

    expect(greeted).toHaveBeenCalledWith({ name: "Ada" });
    expect(dismissed).not.toHaveBeenCalled();
  });

  it("leaves the listeners subscribed", () => {
    const listener = vi.fn();
    const events = replaying();
    events.on("greeted", listener);

    events.clear();
    events.emit("greeted", { name: "Ada" });

    expect(listener).toHaveBeenCalledWith({ name: "Ada" });
  });
});
