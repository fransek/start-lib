import { describe, expect, it, vi } from "vitest";
import { createInProcessFetch, isInProcessRequest } from "./in-process";

const incoming = new Request("https://app.example/en/todos");

function serving() {
  const serve = vi.fn((_: Request) => new Response("ok"));
  const fetchApi = createInProcessFetch(serve, () => incoming);
  const served = () => serve.mock.calls[0][0];
  return { serve, fetchApi, served };
}

describe("createInProcessFetch", () => {
  it("resolves the RPC client's relative URL against the incoming request", async () => {
    const { fetchApi, served } = serving();

    await fetchApi("/api/todos?x=1");

    expect(served().url).toBe("https://app.example/api/todos?x=1");
  });

  it("keeps the call's method and body", async () => {
    const { fetchApi, served } = serving();

    await fetchApi("/api/todos", { method: "POST", body: '{"title":"a"}' });

    expect(served().method).toBe("POST");
    expect(await served().text()).toBe('{"title":"a"}');
  });

  it("answers with what the API answered", async () => {
    const { fetchApi } = serving();

    expect(await (await fetchApi("/api/todos")).text()).toBe("ok");
  });
});

describe("isInProcessRequest", () => {
  it("tells a request made in-process from one off the network", async () => {
    const { fetchApi, served } = serving();

    await fetchApi("/api/todos");

    expect(isInProcessRequest(served())).toBe(true);
    // The same URL, but a request object the fetch never made.
    expect(isInProcessRequest(new Request(served().url))).toBe(false);
  });
});
