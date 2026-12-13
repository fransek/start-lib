import type { LoaderData } from "@fransek/start/api";
import { useDataOrThrow } from "@fransek/start/api";
import {
  authClient,
  processAuthRequest,
  useReloadSession,
} from "@fransek/start/auth";
import { useLocale } from "@fransek/start/i18n";
import type { ModuleProps } from "@fransek/start/module";
import { createModule } from "@fransek/start/module";
import { toast } from "@fransek/start/toast";
import { Alert } from "@fransek/ui/alert";
import { Button, buttonStyles } from "@fransek/ui/button";
import { Card } from "@fransek/ui/card";
import { Input } from "@fransek/ui/input";
import { cn, mergeProps } from "@fransek/ui/utils";
import { Link, useRouter } from "@tanstack/react-router";
import type { SubmitEvent } from "react";
import { useState } from "react";
import client from "./lib/client";
import { authErrorMessages, useAuthTranslations } from "./lib/translations";

export const authModes = ["sign-in", "sign-up", "forgot-password"] as const;
export type AuthMode = (typeof authModes)[number];

export interface AuthProps extends ModuleProps<"div"> {
  /** Which optional paths the deployment offers, from `Auth.loader`. */
  data: LoaderData<typeof client.getFeatures>;
  /** The form to show. The page keeps it in the URL, so each has its own link. */
  mode: AuthMode;
  /**
   * Where to go once signed in, in place of home: the page that sent the
   * visitor here. Must already be a path on this site; see `returnPath`.
   */
  returnTo?: string;
}

/**
 * Sign in, sign up and ask for a password reset link, with email and password,
 * through Better Auth's browser client. A starting point: add providers beside
 * it.
 */
function Auth({ data, mode: requestedMode, returnTo, ...props }: AuthProps) {
  const t = useAuthTranslations();
  const locale = useLocale();
  const router = useRouter();
  const reloadSession = useReloadSession();
  const features = useDataOrThrow(data);
  // A link can ask for a reset that this deployment has no email to send.
  const mode =
    requestedMode === "forgot-password" && !features.passwordReset
      ? "sign-in"
      : requestedMode;
  const [pending, setPending] = useState(false);
  // Tagged with its mode rather than cleared on a switch: back and forward
  // change the mode without a click to clear it in.
  const [notice, setNotice] = useState<{ mode: AuthMode; text: string }>();
  const signingUp = mode === "sign-up";
  const forgotPassword = mode === "forgot-password";
  const copy = {
    "sign-in": {
      title: t.signInTitle,
      description: t.signInDescription,
      submit: t.signIn,
    },
    "sign-up": {
      title: t.signUpTitle,
      description: t.signUpDescription,
      submit: t.signUp,
    },
    "forgot-password": {
      title: t.forgotPasswordTitle,
      description: t.forgotPasswordDescription,
      submit: t.sendResetLink,
    },
  }[mode];
  const linkStyles = cn(
    buttonStyles({ variant: "link", size: "sm" }),
    "self-center",
  );

  async function requestPasswordReset(email: string) {
    // Where the emailed link leads, by way of Better Auth, which adds the
    // token to it.
    const redirectTo = router.buildLocation({
      to: "/$locale/reset-password",
      params: { locale },
    }).href;

    setPending(true);
    // Succeeds whether or not the address has an account, so the form cannot
    // be used to find out which addresses do.
    const [error] = await processAuthRequest(
      authClient.requestPasswordReset({ email, redirectTo }),
      { description: t.requestingReset },
    );
    setPending(false);

    if (error) return toast.error(error);
    setNotice({ mode, text: t.resetLinkSent });
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    if (forgotPassword) return requestPasswordReset(email);
    const password = String(form.get("password"));
    // Where the verification link leads, by way of Better Auth, which checks
    // it first. Sent with sign-in as well, since signing in to an unverified
    // account mails a fresh link.
    const callbackURL = router.buildLocation({
      to: "/$locale/verify-email",
      params: { locale },
    }).href;

    setPending(true);
    const [error, session] = signingUp
      ? await processAuthRequest(
          authClient.signUp.email({
            email,
            password,
            name: String(form.get("name")),
            callbackURL,
          }),
          { description: t.signingUp, messagesByCode: authErrorMessages },
        )
      : await processAuthRequest(
          authClient.signIn.email({
            email,
            password,
            callbackURL,
            fetchOptions: {
              // A successful sign-in answers with `redirect: true` to the same
              // callback, which Better Auth's redirect plugin would follow,
              // sending a verified user to the verification page. This hook
              // runs before the plugin's and shares its `data`, and the form
              // navigates itself.
              onSuccess: (context) => {
                context.data.redirect = false;
              },
            },
          }),
          { description: t.signingIn, messagesByCode: authErrorMessages },
        );
    setPending(false);

    if (error) return toast.error(error);
    // Where email verification is on, signing up sends a link and signs no
    // one in until it is followed.
    if (!session.token) return setNotice({ mode, text: t.checkEmail });
    await reloadSession(
      returnTo ? { href: returnTo } : { to: "/$locale", params: { locale } },
    );
  }

  return (
    <Card {...mergeProps(props, { className: "w-full max-w-sm" })}>
      <Card.Content className="gap-6 p-6">
        <Card.Header className="flex flex-col gap-1">
          <Card.Title render={<h1 />} className="heading-lg">
            {copy.title}
          </Card.Title>
          <Card.Description>{copy.description}</Card.Description>
        </Card.Header>
        {notice?.mode === mode && (
          <Alert variant="success" role="status">
            <Alert.Description>{notice.text}</Alert.Description>
          </Alert>
        )}
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => void handleSubmit(event)}
        >
          {signingUp && (
            <Input label={t.name} name="name" autoComplete="name" required />
          )}
          <Input
            label={t.email}
            name="email"
            type="email"
            autoComplete="email"
            required
          />
          {!forgotPassword && (
            <Input
              label={t.password}
              name="password"
              type="password"
              autoComplete={signingUp ? "new-password" : "current-password"}
              description={signingUp ? t.passwordHint : undefined}
              minLength={8}
              required
            />
          )}
          <Button type="submit" disabled={pending} className="mt-2 w-full">
            {copy.submit}
          </Button>
        </form>
        {/* The same page with another mode keeps the form mounted, so what was
            typed in the email field carries over. */}
        <div className="flex flex-col items-center">
          <Link
            to="/$locale/sign-in"
            params={{ locale }}
            search={{
              mode: mode === "sign-in" ? "sign-up" : "sign-in",
              redirect: returnTo,
            }}
            className={linkStyles}
          >
            {signingUp
              ? t.toSignIn
              : forgotPassword
                ? t.backToSignIn
                : t.toSignUp}
          </Link>
          {mode === "sign-in" && features.passwordReset && (
            <Link
              to="/$locale/sign-in"
              params={{ locale }}
              search={{ mode: "forgot-password", redirect: returnTo }}
              className={linkStyles}
            >
              {t.toForgotPassword}
            </Link>
          )}
        </div>
      </Card.Content>
    </Card>
  );
}

export default createModule(Auth, { loader: client.getFeatures });
