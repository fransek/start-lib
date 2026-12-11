import { getSession } from "@fransek/start/auth";
import { seo } from "@fransek/start/seo";
import { createFileRoute, redirect } from "@tanstack/react-router";
import Auth from "../../modules/auth/auth";

export const Route = createFileRoute("/$locale/sign-in")({
  // Asked here rather than read from the root loader, which has not run yet
  // when `beforeLoad` does.
  beforeLoad: async ({ params }) => {
    if (await getSession()) {
      throw redirect({ to: "/$locale", params });
    }
  },
  head: (ctx) =>
    seo(ctx, {
      title: { en: "Sign in" },
      description: { en: "Sign in or create an account." },
      noindex: true,
    }),
  component: SignIn,
});

function SignIn() {
  return <Auth />;
}
