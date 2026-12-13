import {
  authClient,
  processAuthRequest,
  useReloadSession,
} from "@fransek/start/auth";
import { useLocale } from "@fransek/start/i18n";
import type { ModuleProps } from "@fransek/start/module";
import { createModule } from "@fransek/start/module";
import { toast } from "@fransek/start/toast";
import { Button, buttonStyles } from "@fransek/ui/button";
import { Card } from "@fransek/ui/card";
import { Input } from "@fransek/ui/input";
import { cn, mergeProps } from "@fransek/ui/utils";
import { Link } from "@tanstack/react-router";
import type { SubmitEvent } from "react";
import { useState } from "react";
import {
  resetPasswordErrorMessages,
  useResetPasswordTranslations,
} from "./lib/translations";

export interface ResetPasswordProps extends ModuleProps<"div"> {
  /**
   * From the emailed link, by way of Better Auth's redirect. Absent when the
   * link was invalid or expired, which Better Auth reports instead of a token.
   */
  token?: string;
}

/** Choosing a new password from the link a password reset email carries. */
function ResetPassword({ token, ...props }: ResetPasswordProps) {
  const t = useResetPasswordTranslations();
  const locale = useLocale();
  const reloadSession = useReloadSession();
  const [pending, setPending] = useState(false);
  const linkStyles = cn(
    buttonStyles({ variant: "link", size: "sm" }),
    "self-center",
  );

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    const form = new FormData(event.currentTarget);

    setPending(true);
    const [error] = await processAuthRequest(
      authClient.resetPassword({
        token,
        newPassword: String(form.get("password")),
      }),
      { description: t.resetting, messagesByCode: resetPasswordErrorMessages },
    );
    setPending(false);

    if (error) return toast.error(error);
    toast.success(t.success);
    // The reset revoked every session, this browser's included, so the
    // session the page loaded with is stale.
    await reloadSession({ to: "/$locale/sign-in", params: { locale } });
  }

  return (
    <Card {...mergeProps(props, { className: "w-full max-w-sm" })}>
      <Card.Content className="gap-6 p-6">
        <Card.Header className="flex flex-col gap-1">
          <Card.Title render={<h1 />} className="heading-lg">
            {token ? t.title : t.invalidTitle}
          </Card.Title>
          <Card.Description>
            {token ? t.description : t.invalidDescription}
          </Card.Description>
        </Card.Header>
        {token && (
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => void handleSubmit(event)}
          >
            <Input
              label={t.password}
              name="password"
              type="password"
              autoComplete="new-password"
              description={t.passwordHint}
              minLength={8}
              required
            />
            <Button type="submit" disabled={pending} className="mt-2 w-full">
              {t.submit}
            </Button>
          </form>
        )}
        <Link
          to="/$locale/sign-in"
          params={{ locale }}
          search={token ? {} : { mode: "forgot-password" }}
          className={linkStyles}
        >
          {token ? t.toSignIn : t.toForgotPassword}
        </Link>
      </Card.Content>
    </Card>
  );
}

export default createModule(ResetPassword);
