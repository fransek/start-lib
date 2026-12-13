import { getSession, returnPath } from "@fransek/start/auth";
import { seo } from "@fransek/start/seo";
import {
  createFileRoute,
  redirect,
  stripSearchParams,
} from "@tanstack/react-router";
import z from "zod";
import Auth, { authModes } from "../../modules/auth/auth";

const searchSchema = z.object({
  // Anything else, a typo in a shared link included, opens the sign-in form.
  mode: z.enum(authModes).default("sign-in").catch("sign-in"),
  /** The page to go back to once signed in; see `requireSession`. */
  redirect: z.string().optional().catch(undefined),
});

export const Route = createFileRoute("/$locale/sign-in")({
  validateSearch: searchSchema,
  // Keeps the plain sign-in link free of `?mode=sign-in`.
  search: { middlewares: [stripSearchParams({ mode: "sign-in" })] },
  // Asked here rather than read from the root loader, which has not run yet
  // when `beforeLoad` does.
  beforeLoad: async ({ params, search, location }) => {
    // Checked here, so nothing past this point sees a path off this site.
    const returnTo = returnPath(search.redirect, location.pathname);
    if (await getSession()) {
      throw returnTo
        ? redirect({ href: returnTo })
        : redirect({ to: "/$locale", params });
    }
    return { returnTo };
  },
  // Awaited, unlike most loaders: the form's links depend on it, and it is
  // small enough that showing the form a moment later beats a spinner.
  loader: async () => ({ features: await Auth.loader() }),
  head: (ctx) =>
    seo(ctx, {
      title: { en: "Sign in" },
      description: { en: "Sign in or create an account." },
      noindex: true,
    }),
  component: SignIn,
});

function SignIn() {
  const { mode } = Route.useSearch();
  const { returnTo } = Route.useRouteContext();
  const { features } = Route.useLoaderData();
  return <Auth data={features} mode={mode} returnTo={returnTo} />;
}
