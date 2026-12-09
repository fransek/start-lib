// Apart from `getNonce` in `./document-nonce` because the server entry imports
// this file. Whatever the entry imports is bundled into its chunk, and with
// `@tanstack/react-start` or `@fransek/start/env/client` in there the server fails to
// start: "Export 'ssr_exports' is not defined in module".

/** A fresh value for one response's `script-src 'nonce-…'`. */
export function createNonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes));
}
