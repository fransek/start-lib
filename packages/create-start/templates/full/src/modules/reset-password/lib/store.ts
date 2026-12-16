import type { FieldState } from "@fransek/form";
import { createFieldState } from "@fransek/form";
import { processAuthRequest } from "@fransek/start/auth";
import { getTranslation } from "@fransek/start/i18n";
import { toast } from "@fransek/start/toast";
import { createStore } from "dharma-core/createStore";
import { authClient } from "../../../auth/client";
import { resetPasswordErrorMessages, translations } from "./translations";

const t = () => getTranslation(translations);

export type ResetPasswordState = {
  password: FieldState<string>;
};

export const resetPasswordStore = createStore({
  initialState: { password: createFieldState("") },
  // Global, so it would otherwise keep the new password after the page.
  onDetach: ({ reset }) => reset(),
  actions: ({ get, set }) => ({
    setPassword: (password: FieldState<string>) => set({ password }),
    /** Resolves true once the password has changed. */
    submit: async (token: string) => {
      const [error] = await processAuthRequest(
        authClient.resetPassword({
          token,
          newPassword: get().password.value,
        }),
        {
          description: "Resetting password",
          messagesByCode: resetPasswordErrorMessages,
        },
      );
      if (error) {
        toast.error(error);
        return false;
      }
      toast.success(t().success);
      return true;
    },
  }),
});

export const { setPassword, submit } = resetPasswordStore.actions;
