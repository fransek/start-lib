import type { NavigateOptions } from "@tanstack/react-router";
import { useRouter } from "@tanstack/react-router";
import { useCallback } from "react";
import { clearPromiseCaches } from "../cache/cache";
import { setSessionChanged } from "./session-changed";

/**
 * Brings every view up to date after the browser's session has changed: the
 * one call a sign-in, sign-out, or anything else that changes who is signed in
 * makes once it has succeeded. Changing the cookie tells the router nothing,
 * and `useSession` reads the root loader's copy.
 *
 * Pass `navigateTo` to leave the page first — a sign-out does, since the page
 * being left may need the session that has just ended. The root route reloads
 * the session as part of that navigation if its `shouldReload` is
 * `shouldReloadSession`; otherwise the next page renders once with the old
 * session first.
 */
export function useReloadSession() {
  const router = useRouter();

  return useCallback(
    async (navigateTo?: NavigateOptions) => {
      // Both caches before anything loads: a cached promise or route match
      // from before the change belongs to the previous visitor, and the router
      // would render it while reloading — home with the signed-out visitor's
      // empty list, until the user's own todos arrived.
      clearPromiseCaches();
      router.clearCache();
      if (navigateTo) {
        setSessionChanged(true);
        try {
          await router.navigate(navigateTo);
        } finally {
          setSessionChanged(false);
        }
      }
      // Still needed after a navigation: a parent the next page shares with
      // the one left stays mounted with what it loaded for the old session.
      // The caches the navigation filled make this cheap.
      await router.invalidate();
    },
    [router],
  );
}
