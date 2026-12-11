import { localeRewrite } from "@fransek/start/i18n";
import { ErrorComponent, Loading } from "@fransek/start/module";
import { getNonce } from "@fransek/start/security";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultErrorComponent: ErrorComponent,
    defaultPendingComponent: Loading,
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
