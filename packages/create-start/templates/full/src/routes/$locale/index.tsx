import { seo } from "@fransek/start/seo";
import { createFileRoute } from "@tanstack/react-router";
import GettingStarted from "../../modules/getting-started/getting-started";
import Todos from "../../modules/todos/todos";

export const Route = createFileRoute("/$locale/")({
  // Not awaited: the todos suspend on their own while the rest renders.
  loader: () => ({ todos: Todos.loader() }),
  head: (ctx) =>
    seo(ctx, {
      title: { en: "Home" },
      description: { en: "An app built on @fransek/start." },
    }),
  component: Home,
});

function Home() {
  const { todos } = Route.useLoaderData();

  return (
    <div className="flex w-full max-w-5xl flex-col items-center gap-16">
      <Todos data={todos} />
      <GettingStarted />
    </div>
  );
}
