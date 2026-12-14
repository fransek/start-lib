import { robotsHandler } from "@fransek/start/seo";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/robots.txt")({
  server: { handlers: { GET: robotsHandler() } },
});
