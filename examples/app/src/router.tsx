import { localeRewrite } from "@fransek/start/i18n/rewrite";
import { ErrorComponent } from "@fransek/start/module/error-component";
import Loading from "@fransek/start/module/loading";
import { getNonce } from "@fransek/start/security/document-nonce";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultErrorComponent: ErrorComponent,
    defaultPendingComponent: Loading,
    ssr: { nonce: getNonce() },
    rewrite: localeRewrite,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
