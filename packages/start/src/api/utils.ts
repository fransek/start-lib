import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestContext } from "../request/context";

/**
 * The current request's id, or `undefined` where there is no request to read
 * one from — the browser, a unit test, a script.
 */
export const getRequestId = createIsomorphicFn().server(
  () => getRequestContext()?.requestId,
);
