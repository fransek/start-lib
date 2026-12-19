import { createIsomorphicFn } from "@tanstack/react-start";
import { waitUntil } from "@vercel/functions";
import type { PostHog } from "posthog-js";
import { clientEnv } from "../env/client";
import type { AppError } from "../error/error";
import { phServerClient } from "./client";
import { getDistinctId } from "./distinct-id";

/**
 * The browser SDK, loaded only where PostHog is configured: it is the largest
 * thing the package would otherwise put in every page's bundle, and without a
 * key `PostHogProvider` never initializes it, so every call would be a no-op.
 */
function withPostHog(fn: (posthog: PostHog) => void) {
  if (!clientEnv.VITE_POSTHOG_KEY) return;
  void import("posthog-js").then(({ default: posthog }) => fn(posthog));
}

/**
 * Reports an `AppError` to PostHog, flattening its metadata into properties so
 * errors can be grouped without parsing the message. `AppError` calls this from
 * its constructor, so there is rarely a reason to call it directly.
 */
export const captureAppError = createIsomorphicFn()
  .server((error: AppError, disableDistinctId?: boolean) => {
    waitUntil(
      phServerClient.captureExceptionImmediate(
        error,
        // Asking would call straight back into the lookup that failed.
        disableDistinctId ? undefined : getDistinctId(),
        {
          type: error.type,
          severity: error.severity,
          description: error.description,
          validationErrors: error.validationErrors,
          context: error.context,
          id: error.id,
          requestId: error.requestId,
        },
      ),
    );
  })
  .client((error: AppError, _?: boolean) => {
    withPostHog((posthog) =>
      posthog.captureException(error, {
        type: error.type,
        severity: error.severity,
        description: error.description,
        validationErrors: error.validationErrors,
        context: error.context,
        id: error.id,
        requestId: error.requestId,
      }),
    );
  });

/**
 * Ties subsequent events to a signed-in user. A no-op on the server, which
 * identifies from the request cookie instead.
 */
export const identifyUser = createIsomorphicFn()
  .client((id: string, properties?: Record<string, unknown>) => {
    withPostHog((posthog) => posthog.identify(id, properties));
  })
  .server(() => {});

/**
 * Drops the identity tying events to a user. Only call it once sign-out has
 * succeeded: resetting while the session is live attributes a signed-in user's
 * events to a fresh anonymous id.
 */
export const resetIdentity = createIsomorphicFn()
  .client(() => {
    withPostHog((posthog) => posthog.reset());
  })
  .server(() => {});

/**
 * Records the visitor's answer to the application's consent prompt, for an
 * application whose config sets `analytics.requireConsent`. `true` lets
 * PostHog use cookies and storage; `false` keeps it cookieless. PostHog
 * remembers the answer itself, so calling it again on a later visit with the
 * same answer changes nothing. A no-op on the server and without PostHog.
 */
export const setAnalyticsConsent = createIsomorphicFn()
  .client((granted: boolean) => {
    withPostHog((posthog) => {
      if (granted) {
        posthog.opt_in_capturing();
      } else {
        posthog.opt_out_capturing();
      }
    });
  })
  .server(() => {});
