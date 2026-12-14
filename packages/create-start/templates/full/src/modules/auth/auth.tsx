import { Field, Form, FormState } from "@fransek/form";
import { zodValidator } from "@fransek/form/zod";
import type { LoaderData } from "@fransek/start/api";
import { useDataOrThrow } from "@fransek/start/api";
import { useReloadSession } from "@fransek/start/auth";
import { useLocale } from "@fransek/start/i18n";
import type { ModuleProps } from "@fransek/start/module";
import { createModule } from "@fransek/start/module";
import { Alert } from "@fransek/ui/alert";
import { Button, buttonStyles } from "@fransek/ui/button";
import { Card } from "@fransek/ui/card";
import { Input } from "@fransek/ui/input";
import { cn, mergeProps } from "@fransek/ui/utils";
import { Link, useRouter } from "@tanstack/react-router";
import { useStore } from "dharma-react/useStore";
import client from "./lib/client";
import { authSchema } from "./lib/schemas";
import { authStore, setEmail, setName, setPassword, submit } from "./lib/store";
import { useAuthTranslations } from "./lib/translations";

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
  const { name, email, password, notice } = useStore(authStore);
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

  async function handleSubmit() {
    const links = {
      resetPassword: router.buildLocation({
        to: "/$locale/reset-password",
        params: { locale },
      }).href,
      verifyEmail: router.buildLocation({
        to: "/$locale/verify-email",
        params: { locale },
      }).href,
    };
    if (!(await submit(mode, links))) return;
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
        <Form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={handleSubmit}
        >
          {signingUp && (
            <Field
              state={name}
              onChange={setName}
              validation={{ onChange: zodValidator(authSchema.name) }}
            >
              {(field) => (
                <Input
                  label={t.name}
                  autoComplete="name"
                  value={field.value}
                  onValueChange={field.handleChange}
                  onBlur={field.handleBlur}
                  ref={field.focusRef}
                  errorMessage={field.errorMessage}
                  invalid={!!field.errorMessage}
                />
              )}
            </Field>
          )}
          <Field
            state={email}
            onChange={setEmail}
            validation={{ onChange: zodValidator(authSchema.email) }}
          >
            {(field) => (
              <Input
                label={t.email}
                type="email"
                autoComplete="email"
                value={field.value}
                onValueChange={field.handleChange}
                onBlur={field.handleBlur}
                ref={field.focusRef}
                errorMessage={field.errorMessage}
                invalid={!!field.errorMessage}
              />
            )}
          </Field>
          {!forgotPassword && (
            <Field
              state={password}
              onChange={setPassword}
              validation={{
                onChange: zodValidator(
                  signingUp ? authSchema.newPassword : authSchema.password,
                ),
              }}
            >
              {(field) => (
                <Input
                  label={t.password}
                  type="password"
                  autoComplete={signingUp ? "new-password" : "current-password"}
                  description={signingUp ? t.passwordHint : undefined}
                  value={field.value}
                  onValueChange={field.handleChange}
                  onBlur={field.handleBlur}
                  ref={field.focusRef}
                  errorMessage={field.errorMessage}
                  invalid={!!field.errorMessage}
                />
              )}
            </Field>
          )}
          <FormState>
            {({ isSubmitting }) => (
              <Button
                type="submit"
                disabled={isSubmitting}
                className="mt-2 w-full"
                // Keeps focus in the field: its blur would show its error and
                // push the button out from under the pointer before mouseup,
                // losing the click. Submitting validates every field anyway.
                onMouseDown={(event) => event.preventDefault()}
              >
                {copy.submit}
              </Button>
            )}
          </FormState>
        </Form>
        {/* The same page with another mode keeps the store, so what was typed
            in the email field carries over. */}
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

export default createModule(Auth, {
  loader: client.getFeatures,
  // Worked out from the deployment's environment, so they cannot change while
  // the page is open; without this a hover's preload and the click each asked.
  cache: { maxAge: Infinity },
});
