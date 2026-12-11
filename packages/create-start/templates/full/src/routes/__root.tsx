import { PostHogProvider } from "@fransek/start/analytics";
import { getSession } from "@fransek/start/auth";
import { useLocale } from "@fransek/start/i18n";
import { ErrorBoundary, Suspense } from "@fransek/start/module";
import { getOrigin } from "@fransek/start/seo";
import { ThemeHead } from "@fransek/start/theme";
import { ToastProvider } from "@fransek/start/toast";
import {
  HeadContent,
  Scripts,
  createRootRoute,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import type { ReactNode } from "react";

export const Route = createRootRoute({
  beforeLoad: () => ({ origin: getOrigin() }),
  // The signed-in user, which `useSession` reads on any page.
  loader: () => getSession(),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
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
      </head>
      <body>
        <PostHogProvider>
          <main>
            <ErrorBoundary
              resetKeys={[href]}
              reload={() => void router.invalidate()}
            >
              <Suspense>{children}</Suspense>
            </ErrorBoundary>
          </main>
          <ToastProvider />
        </PostHogProvider>
        <Scripts />
      </body>
    </html>
  );
}
