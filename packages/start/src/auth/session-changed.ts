let sessionChanged = false;

/**
 * For the root route's `shouldReload`, beside `getSession` as its loader: true
 * while `useReloadSession` is leaving a page after the session changed.
 *
 * The root match stays mounted across a navigation, so the router does not
 * reload it, and the next page would render once with the old session — the
 * signed-out home page drawn as signed in — before `useReloadSession`
 * invalidates it. Invalidating first is no better: the page being left would
 * load again without its session, and a protected one would redirect to
 * sign-in.
 */
export function shouldReloadSession() {
  return sessionChanged;
}

/** Set by `useReloadSession` around its navigation; see `shouldReloadSession`. */
export function setSessionChanged(changed: boolean) {
  sessionChanged = changed;
}
