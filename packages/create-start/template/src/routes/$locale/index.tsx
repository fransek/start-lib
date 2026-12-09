import { invokeRPC } from "@fransek/start/api/communication";
import { toLoaderResult, useData } from "@fransek/start/api/loader-data";
import { client } from "@fransek/start/api/rpc";
import { seo } from "@fransek/start/seo/seo";
import { createFileRoute } from "@tanstack/react-router";
import z from "zod";

// Outside the route: inferred inline, the loader's type would depend on the
// route that the component reading it belongs to, and come out `unknown`.
async function loadGreeting(name: string) {
  return toLoaderResult(
    await invokeRPC(client.api.greeting.$get({ query: { name } })),
  );
}

export const Route = createFileRoute("/$locale/")({
  validateSearch: z.object({ name: z.string().optional() }),
  loaderDeps: ({ search }) => ({ name: search.name ?? "world" }),
  loader: ({ deps }) => loadGreeting(deps.name),
  head: (ctx) =>
    seo(ctx, {
      title: { en: "Home" },
      description: { en: "An app built on @fransek/start." },
    }),
  component: Home,
});

function Home() {
  // A variable first: passed straight to `useData`, the router infers its
  // selector from that parameter and the data comes out `unknown`.
  const loaderData = Route.useLoaderData();
  const [error, data] = useData(loaderData);
  return (
    <>
      <h1>Start app</h1>
      {error ? (
        <p role="alert">{error.displayMessage}</p>
      ) : (
        <p>{data.greeting}</p>
      )}
      <p>
        Try <a href="?name=Ada">?name=Ada</a> or{" "}
        <a href="?name=error">?name=error</a>, then edit{" "}
        <code>src/routes/$locale/index.tsx</code> and{" "}
        <code>src/server/greeting.ts</code>.
      </p>
    </>
  );
}
