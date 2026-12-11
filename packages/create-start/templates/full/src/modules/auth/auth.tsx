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
import { Button } from "@fransek/ui/button";
import { Card } from "@fransek/ui/card";
import { Input } from "@fransek/ui/input";
import { mergeProps } from "@fransek/ui/utils";
import type { SubmitEvent } from "react";
import { useState } from "react";
import { useAuthTranslations } from "./lib/translations";

/**
 * Sign in and sign up with email and password, through Better Auth's browser
 * client. A starting point: add providers or a password reset beside it.
 */
function Auth(props: ModuleProps<"div">) {
  const t = useAuthTranslations();
  const locale = useLocale();
  const reloadSession = useReloadSession();
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const signingUp = mode === "sign-up";

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));

    setPending(true);
    const [error, data] = signingUp
      ? await processAuthRequest(
          authClient.signUp.email({
            email,
            password,
            name: String(form.get("name")),
          }),
          { description: t.signingUp },
        )
      : await processAuthRequest(authClient.signIn.email({ email, password }), {
          description: t.signingIn,
        });
    setPending(false);

    if (error) return toast.error(error);
    // Where email verification is on, signing up sends a link and signs no
    // one in until it is followed.
    if (!data.token) return setNotice(t.checkEmail);
    await reloadSession({ to: "/$locale", params: { locale } });
  }

  return (
    <Card {...mergeProps(props, { className: "w-full max-w-sm" })}>
      <Card.Content className="gap-6 p-6">
        <Card.Header className="flex flex-col gap-1">
          <Card.Title render={<h1 />} className="heading-lg">
            {signingUp ? t.signUpTitle : t.signInTitle}
          </Card.Title>
          <Card.Description>
            {signingUp ? t.signUpDescription : t.signInDescription}
          </Card.Description>
        </Card.Header>
        {notice && (
          <Alert variant="success" role="status">
            <Alert.Description>{notice}</Alert.Description>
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
          <Input
            label={t.password}
            name="password"
            type="password"
            autoComplete={signingUp ? "new-password" : "current-password"}
            description={signingUp ? t.passwordHint : undefined}
            minLength={8}
            required
          />
          <Button type="submit" disabled={pending} className="mt-2 w-full">
            {signingUp ? t.signUp : t.signIn}
          </Button>
        </form>
        <Button
          variant="link"
          size="sm"
          className="self-center"
          onClick={() => {
            setNotice(null);
            setMode(signingUp ? "sign-in" : "sign-up");
          }}
        >
          {signingUp ? t.toSignIn : t.toSignUp}
        </Button>
      </Card.Content>
    </Card>
  );
}

export default createModule(Auth);
