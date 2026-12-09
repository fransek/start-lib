import * as enabled from "virtual:@fransek/start/enabled-features";

/**
 * Which optional features the application turned on, through the Vite
 * plugin's options. Read where a feature changes what the package itself
 * requires, such as the environment it validates.
 */
export const enabledFeatures: { auth: boolean; analytics: boolean } = {
  auth: enabled.auth,
  analytics: enabled.analytics,
};
