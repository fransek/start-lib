import { Field, Form, FormState } from "@fransek/form";
import { zodValidator } from "@fransek/form/zod";
import { useReloadSession } from "@fransek/start/auth";
import { useLocale } from "@fransek/start/i18n";
import type { ModuleProps } from "@fransek/start/module";
import { createModule } from "@fransek/start/module";
import { Button, buttonStyles } from "@fransek/ui/button";
import { Card } from "@fransek/ui/card";
import { Input } from "@fransek/ui/input";
import { cn, mergeProps } from "@fransek/ui/utils";
import { Link } from "@tanstack/react-router";
import { useStore } from "dharma-react/useStore";
import { newPasswordSchema } from "./lib/schemas";
import { resetPasswordStore, setPassword, submit } from "./lib/store";
import { useResetPasswordTranslations } from "./lib/translations";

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
  const password = useStore(resetPasswordStore, (state) => state.password);
  const linkStyles = cn(
    buttonStyles({ variant: "link", size: "sm" }),
    "self-center",
  );

  async function handleSubmit() {
    if (!token || !(await submit(token))) return;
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
          <Form
            noValidate
            className="flex flex-col gap-4"
            onSubmit={handleSubmit}
          >
            <Field
              state={password}
              onChange={setPassword}
              validation={{ onChange: zodValidator(newPasswordSchema) }}
            >
              {(field) => (
                <Input
                  label={t.password}
                  type="password"
                  autoComplete="new-password"
                  description={t.passwordHint}
                  value={field.value}
                  onValueChange={field.handleChange}
                  onBlur={field.handleBlur}
                  ref={field.focusRef}
                  errorMessage={field.errorMessage}
                  invalid={!!field.errorMessage}
                />
              )}
            </Field>
            <FormState>
              {({ isSubmitting }) => (
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-2 w-full"
                  // Keeps focus in the field: its blur would show its error
                  // and push the button out from under the pointer before
                  // mouseup, losing the click.
                  onMouseDown={(event) => event.preventDefault()}
                >
                  {t.submit}
                </Button>
              )}
            </FormState>
          </Form>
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
