const MASK = "<MASKED>";

/**
 * A URL as analytics may record it: every query value masked, keys kept, and no
 * credentials or fragment. Masks every value rather than a list of sensitive
 * names, because a list leaks the first time a param nobody thought of carries
 * a secret, as `?token=` on the password-reset page does. A secret in the path
 * itself is the caller's to keep out.
 */
export function maskUrl(input: string | URL): string {
  const url = new URL(input);
  // Assembled by hand: `URLSearchParams` would percent-encode the mask.
  const query = [...url.searchParams.keys()]
    .map((key) => `${encodeURIComponent(key)}=${MASK}`)
    .join("&");
  return `${url.origin}${url.pathname}${query ? `?${query}` : ""}`;
}
