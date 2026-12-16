import type { FieldState } from "@fransek/form";
import { createFieldState } from "@fransek/form";
import { processAuthRequest } from "@fransek/start/auth";
import { getTranslation } from "@fransek/start/i18n";
import { toast } from "@fransek/start/toast";
import { createStore } from "dharma-core/createStore";
import { authClient } from "../../../auth/client";
import type { AuthMode } from "../auth";
import { authErrorMessages, translations } from "./translations";

export type AuthLinks = { resetPassword: string; verifyEmail: string };

export type AuthState = {
  name: FieldState<string>;
  email: FieldState<string>;
  password: FieldState<string>;
  // Tagged with its mode rather than cleared on a switch: the mode is in the
  // URL, and back and forward change it without an action to clear it in.
  notice: { mode: AuthMode; text: string } | null;
};

function initializeState(): AuthState {
  return {
    name: createFieldState(""),
    email: createFieldState(""),
    password: createFieldState(""),
    notice: null,
  };
}

export const authStore = createStore({
  initialState: initializeState(),
  // Global, so it would otherwise keep a password typed on a visit to the
  // sign-in page until the next one.
  onDetach: ({ reset }) => reset(),
  actions: ({ get, set }) => {
    const t = () => getTranslation(translations);

    /** Clears what was typed, except the email, for the next attempt. */
    const done = (mode: AuthMode, text: string) =>
      set({ ...initializeState(), email: get().email, notice: { mode, text } });

    return {
      setName: (name: FieldState<string>) => set({ name }),
      setEmail: (email: FieldState<string>) => set({ email }),
      setPassword: (password: FieldState<string>) => set({ password }),
      /**
       * Submits the form for `mode`. Resolves true when it signed someone in,
       * which is the caller's cue to reload the session and leave the page.
       *
       * @param links Where the emailed links lead, by way of Better Auth,
       * which checks them first: `resetPassword` gets the reset token added,
       * `verifyEmail` is where a verification link lands. Built by the
       * caller, which has the router.
       */
      submit: async (mode: AuthMode, links: AuthLinks) => {
        const email = get().email.value.trim();

        if (mode === "forgot-password") {
          // Succeeds whether or not the address has an account, so the form
          // cannot be used to find out which addresses do.
          const [error] = await processAuthRequest(
            authClient.requestPasswordReset({
              email,
              redirectTo: links.resetPassword,
            }),
            { description: "Requesting a password reset" },
          );
          if (error) toast.error(error);
          else done(mode, t().resetLinkSent);
          return false;
        }

        const password = get().password.value;
        const [error, session] =
          mode === "sign-up"
            ? await processAuthRequest(
                authClient.signUp.email({
                  email,
                  password,
                  name: get().name.value.trim(),
                  callbackURL: links.verifyEmail,
                }),
                {
                  description: "Signing up",
                  messagesByCode: authErrorMessages,
                },
              )
            : await processAuthRequest(
                // With the callback too, since signing in to an unverified
                // account mails a fresh link.
                authClient.signIn.email({
                  email,
                  password,
                  callbackURL: links.verifyEmail,
                  fetchOptions: {
                    // A successful sign-in answers with `redirect: true` to
                    // the same callback, which Better Auth's redirect plugin
                    // would follow, sending a verified user to the
                    // verification page. This hook runs before the plugin's
                    // and shares its `data`, and the form navigates itself.
                    onSuccess: (context) => {
                      context.data.redirect = false;
                    },
                  },
                }),
                {
                  description: "Signing in",
                  messagesByCode: authErrorMessages,
                },
              );

        if (error) {
          toast.error(error);
          return false;
        }
        // Where email verification is on, signing up sends a link and signs
        // no one in until it is followed.
        if (!session.token) {
          done(mode, t().checkEmail);
          return false;
        }
        set(initializeState());
        return true;
      },
    };
  },
});

export const { setName, setEmail, setPassword, submit } = authStore.actions;
