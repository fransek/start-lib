import { createIsomorphicFn } from "@tanstack/react-start";
import { waitUntil } from "@vercel/functions";
import posthog from "posthog-js";
import type { AppError } from "../error/error";
import { phServerClient } from "./client";
import { getDistinctId } from "./distinct-id";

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
    posthog.captureException(error, {
      type: error.type,
      severity: error.severity,
      description: error.description,
      validationErrors: error.validationErrors,
      context: error.context,
      id: error.id,
      requestId: error.requestId,
    });
  });

/**
 * Ties subsequent events to a signed-in user. A no-op on the server, which
 * identifies from the request cookie instead.
 */
export const identifyUser = createIsomorphicFn()
  .client((id: string, properties?: Record<string, unknown>) => {
    posthog.identify(id, properties);
  })
  .server(() => {});

/**
 * Drops the identity tying events to a user. Only call it once sign-out has
 * succeeded: resetting while the session is live attributes a signed-in user's
 * events to a fresh anonymous id.
 */
export const resetIdentity = createIsomorphicFn()
  .client(() => {
    posthog.reset();
  })
  .server(() => {});
