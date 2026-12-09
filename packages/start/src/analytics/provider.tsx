import { PostHogProvider as BasePostHogProvider } from "@posthog/react";
import posthog from "posthog-js";
import type { ReactNode } from "react";
import { getClientUser } from "../app/features";
import { clientEnv } from "../env/client";

if (typeof window !== "undefined" && clientEnv.VITE_POSTHOG_KEY) {
  posthog.init(clientEnv.VITE_POSTHOG_KEY, {
    api_host: clientEnv.VITE_POSTHOG_HOST || "https://us.i.posthog.com",
    person_profiles: "identified_only",
    capture_pageview: false,
    defaults: "2025-11-30",
    // The password-reset page is opened with `?token=`, a live credential, in
    // its URL. It is stripped once read, but anything captured before that
    // would carry it in `$current_url`.
    mask_personal_data_properties: true,
    custom_personal_data_properties: ["token"],
    loaded: async (client) => {
      // Without auth there is nobody to identify, and this resolves `null`.
      const user = await getClientUser();
      if (user) {
        client.identify(user.id, { email: user.email, name: user.name });
      }
    },
  });
}

interface PostHogProviderProps {
  children: ReactNode;
}

export default function PostHogProvider({ children }: PostHogProviderProps) {
  return <BasePostHogProvider client={posthog}>{children}</BasePostHogProvider>;
}
