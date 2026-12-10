import { client, invokeRPC, toLoaderResult, useData } from "@fransek/start/api";
import { signOut, useReloadSession, useSession } from "@fransek/start/auth";
import { seo } from "@fransek/start/seo";
import { toast } from "@fransek/start/toast";
import { Link, createFileRoute } from "@tanstack/react-router";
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
      <Account />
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

function Account() {
  const user = useSession();
  const reloadSession = useReloadSession();
  const { locale } = Route.useParams();

  if (!user) {
    return (
      <p>
        <Link to="/$locale/sign-in" params={{ locale }}>
          Sign in
        </Link>
      </p>
    );
  }

  async function handleSignOut() {
    const [error] = await signOut();
    if (error) return toast.error(error);
    await reloadSession();
  }

  return (
    <p>
      Signed in as {user.email}.{" "}
      <button type="button" onClick={() => void handleSignOut()}>
        Sign out
      </button>
    </p>
  );
}
