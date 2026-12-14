import { seo } from "@fransek/start/seo";
import { createFileRoute } from "@tanstack/react-router";
import z from "zod";
import VerifyEmail from "../../modules/verify-email/verify-email";

// Better Auth verifies the link before redirecting here, adding `?error=` only
// when it could not.
const searchSchema = z.object({
  error: z.string().optional().catch(undefined),
});

export const Route = createFileRoute("/$locale/verify-email")({
  validateSearch: searchSchema,
  head: (ctx) =>
    seo(ctx, {
      title: { en: "Verify email" },
      description: { en: "Confirm the email address for your account." },
      noindex: true,
    }),
  component: VerifyEmailPage,
});

function VerifyEmailPage() {
  const { error } = Route.useSearch();
  return <VerifyEmail failed={!!error} />;
}
