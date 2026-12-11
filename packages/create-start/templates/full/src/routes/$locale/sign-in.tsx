import { getSession } from "@fransek/start/auth";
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
});

export const Route = createFileRoute("/$locale/sign-in")({
  validateSearch: searchSchema,
  // Keeps the plain sign-in link free of `?mode=sign-in`.
  search: { middlewares: [stripSearchParams({ mode: "sign-in" })] },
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
  const { mode } = Route.useSearch();
  return <Auth mode={mode} />;
}
