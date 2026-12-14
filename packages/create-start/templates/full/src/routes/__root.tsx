import { PostHogProvider } from "@fransek/start/analytics";
import { getSession, shouldReloadSession } from "@fransek/start/auth";
import { useLocale } from "@fransek/start/i18n";
import { ErrorBoundary, Suspense } from "@fransek/start/module";
import { OpenGraphLocales, getOrigin } from "@fransek/start/seo";
import { ThemeHead } from "@fransek/start/theme";
import { ToastProvider } from "@fransek/start/toast";
import { TanStackDevtools } from "@tanstack/react-devtools";
import {
  HeadContent,
  Scripts,
  createRootRoute,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";
import type { ReactNode } from "react";
import Footer from "../modules/footer/footer";
import Header from "../modules/header/header";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
  beforeLoad: () => ({ origin: getOrigin() }),
  // The signed-in user, which `useSession` reads on any page.
  //
  // Blocking, because the root reloads only after a sign-in or sign-out, and
  // the router's default there is to render the new page with the old session
  // while it asks again: a sign-in redirect would paint the next page as
  // signed out first.
  loader: { handler: () => getSession(), staleReloadMode: "blocking" },
  // Otherwise the root stays loaded while a sign-out leaves the page, and home
  // renders once as signed in.
  shouldReload: shouldReloadSession,
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      // The files in `public/`, which an app replaces under the same names.
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      {
        rel: "icon",
        href: "/favicon-96x96.png",
        type: "image/png",
        sizes: "96x96",
      },
      { rel: "shortcut icon", href: "/favicon.ico" },
      {
        rel: "apple-touch-icon",
        href: "/apple-touch-icon.png",
        sizes: "180x180",
      },
      { rel: "manifest", href: "/site.webmanifest" },
    ],
  }),
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: ReactNode }) {
  const locale = useLocale();
  const router = useRouter();
  const href = useRouterState({ select: (state) => state.location.href });

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <ThemeHead />
        <HeadContent />
        <OpenGraphLocales locale={locale} />
      </head>
      <body className="flex min-h-screen flex-col bg-background font-sans text-foreground antialiased">
        <PostHogProvider>
          <Header />
          <main className="flex flex-1 flex-col items-center px-4 py-16 sm:py-24">
            <ErrorBoundary
              resetKeys={[href]}
              reload={() => void router.invalidate()}
            >
              <Suspense>{children}</Suspense>
            </ErrorBoundary>
          </main>
          <Footer />
          <ToastProvider />
          <TanStackDevtools
            config={{ position: "bottom-right" }}
            plugins={[
              {
                name: "TanStack Router",
                render: <TanStackRouterDevtoolsPanel />,
              },
            ]}
          />
        </PostHogProvider>
        <Scripts />
      </body>
    </html>
  );
}
