import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestContext } from "../request/context";

/**
 * The CSP nonce of the document being rendered, for the router's `ssr.nonce`,
 * which puts it on every script the router emits.
 *
 * On the server it is the one `src/server.ts` put on the request context, and
 * the response's policy names. In the browser the nonce attribute itself reads
 * back empty, so the router's `csp-nonce` meta tag is where it is found again;
 * without it the client would render scripts with a different nonce from the
 * server's.
 */
export const getNonce = createIsomorphicFn()
  .server(() => getRequestContext()?.nonce)
  .client(
    () =>
      document.querySelector<HTMLMetaElement>('meta[property="csp-nonce"]')
        ?.content,
  );
