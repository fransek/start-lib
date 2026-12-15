import { requireSignedIn } from "@fransek/start/auth";
import { seo } from "@fransek/start/seo";
import { createFileRoute, redirect } from "@tanstack/react-router";
import Account from "../../modules/account/account";

export const Route = createFileRoute("/$locale/account")({
  // A signed-out visitor signs in first and comes back here.
  beforeLoad: (options) =>
    requireSignedIn(options, {
      signIn: (returnTo) =>
        redirect({
          to: "/$locale/sign-in",
          params: options.params,
          search: { redirect: returnTo },
        }),
    }),
  head: (ctx) =>
    seo(ctx, {
      title: { en: "Account" },
      description: { en: "Your account." },
      noindex: true,
    }),
  component: AccountPage,
});

function AccountPage() {
  const { session } = Route.useRouteContext();
  return <Account user={session} />;
}
