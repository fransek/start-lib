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
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
