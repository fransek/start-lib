import { fulfilled, mapTracked } from "@fransek/start/utils/promises";
import { createFileRoute } from "@tanstack/react-router";
import { use } from "react";

const greeting = mapTracked(fulfilled("@fransek/start"), (name) => name);

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  return (
    <main>
      <h1>Example app</h1>
      <p>
        Rendered with a tracked promise from{" "}
        <code>{use(greeting as Promise<string>)}</code>.
      </p>
    </main>
  );
}
