import { localeRewrite } from "@fransek/start/i18n";
import { ErrorComponent, Loading, NotFound } from "@fransek/start/module";
import { getNonce } from "@fransek/start/security";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultErrorComponent: ErrorComponent,
    defaultNotFoundComponent: NotFound,
    defaultPendingComponent: Loading,
    defaultPendingMs: 300,
    defaultPendingMinMs: 400,
    // The module caches decide freshness, and a write invalidates them by tag.
    // A preloaded match the router held on to would outlive that invalidation.
    defaultPreloadStaleTime: 0,
    ssr: { nonce: getNonce() },
    // Serves each page under its locale's prefix.
    rewrite: localeRewrite,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
