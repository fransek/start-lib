import { useLocale } from "@fransek/start/i18n/hooks";
import { ErrorBoundary } from "@fransek/start/module/error-boundary";
import { Suspense } from "@fransek/start/module/suspense";
import { getOrigin } from "@fransek/start/seo/origin";
import { ThemeHead } from "@fransek/start/theme/theme-head";
import { ToastProvider } from "@fransek/start/toast/toast";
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
        <main>
          <ErrorBoundary
            resetKeys={[href]}
            reload={() => void router.invalidate()}
          >
            <Suspense>{children}</Suspense>
          </ErrorBoundary>
        </main>
        <ToastProvider />
        <Scripts />
      </body>
    </html>
  );
}
