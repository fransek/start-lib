import {
  authClient,
  processAuthRequest,
  useReloadSession,
} from "@fransek/start/auth";
import { seo } from "@fransek/start/seo";
import { toast } from "@fransek/start/toast";
import { Link, createFileRoute } from "@tanstack/react-router";
import type { SubmitEvent } from "react";
import { useState } from "react";

export const Route = createFileRoute("/$locale/sign-in")({
  head: (ctx) =>
    seo(ctx, {
      title: { en: "Sign in" },
      description: { en: "Sign in or create an account." },
    }),
  component: SignIn,
});

/**
 * Email and password, through Better Auth's browser client. A starting point:
 * style it, or replace it with your own forms.
 */
function SignIn() {
  const { locale } = Route.useParams();
  const reloadSession = useReloadSession();
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));

    setPending(true);
    const [error, data] =
      mode === "sign-in"
        ? await processAuthRequest(
            authClient.signIn.email({ email, password }),
            { description: "Signing in" },
          )
        : await processAuthRequest(
            authClient.signUp.email({
              email,
              password,
              name: String(form.get("name")),
            }),
            { description: "Signing up" },
          );
    setPending(false);

    if (error) return toast.error(error);
    // Where email verification is on, signing up sends a link and signs no
    // one in until it is followed.
    if (!data.token) {
      return setNotice("Check your email for a link to verify your address.");
    }
    await reloadSession({ to: "/$locale", params: { locale } });
  }

  return (
    <>
      <h1>{mode === "sign-in" ? "Sign in" : "Create an account"}</h1>
      {notice && <p role="status">{notice}</p>}
      <form onSubmit={(event) => void handleSubmit(event)}>
        {mode === "sign-up" && (
          <p>
            <label>
              Name <input name="name" autoComplete="name" required />
            </label>
          </p>
        )}
        <p>
          <label>
            Email{" "}
            <input name="email" type="email" autoComplete="email" required />
          </label>
        </p>
        <p>
          <label>
            Password{" "}
            <input
              name="password"
              type="password"
              autoComplete={
                mode === "sign-in" ? "current-password" : "new-password"
              }
              minLength={8}
              required
            />
          </label>
        </p>
        <button type="submit" disabled={pending}>
          {mode === "sign-in" ? "Sign in" : "Create account"}
        </button>
      </form>
      <p>
        <button
          type="button"
          onClick={() => setMode(mode === "sign-in" ? "sign-up" : "sign-in")}
        >
          {mode === "sign-in"
            ? "No account yet? Create one"
            : "Have an account? Sign in"}
        </button>{" "}
        <Link to="/$locale" params={{ locale }}>
          Back home
        </Link>
      </p>
    </>
  );
}
