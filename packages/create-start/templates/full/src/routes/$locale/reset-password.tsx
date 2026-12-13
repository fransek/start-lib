import { seo } from "@fransek/start/seo";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import z from "zod";
import ResetPassword from "../../modules/reset-password/reset-password";

// Better Auth redirects here from the emailed link with `?token=` when it is
// valid and `?error=INVALID_TOKEN` when it is not.
const searchSchema = z.object({
  token: z.string().optional().catch(undefined),
  error: z.string().optional().catch(undefined),
});

export const Route = createFileRoute("/$locale/reset-password")({
  validateSearch: searchSchema,
  head: (ctx) =>
    seo(ctx, {
      title: { en: "Reset password" },
      description: { en: "Choose a new password for your account." },
      noindex: true,
    }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  // Kept past the address bar, which loses it below: left there, the token
  // would go out in analytics' URL properties and in the `Referer` of anything
  // the page loads, while it is still good for setting the password.
  const [token] = useState(search.token);

  useEffect(() => {
    if (search.token) {
      void navigate({
        to: ".",
        search: (prev) => ({ ...prev, token: undefined }),
        replace: true,
      });
    }
  }, [search.token, navigate]);

  return <ResetPassword token={search.error ? undefined : token} />;
}
