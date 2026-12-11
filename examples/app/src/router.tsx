import { localeRewrite } from "@fransek/start/i18n/rewrite";
import { ErrorComponent } from "@fransek/start/module/error-component";
import Loading from "@fransek/start/module/loading";
import { NotFound } from "@fransek/start/module/not-found";
import { getNonce } from "@fransek/start/security/document-nonce";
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
    rewrite: localeRewrite,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
