import { createInProcessFetch } from "@fransek/start/api/in-process";
import { createRequestContext } from "@fransek/start/request/create";
import { withSecurityHeaders } from "@fransek/start/security/headers";
import { getRequest } from "@tanstack/react-start/server";
import handler, { createServerEntry } from "@tanstack/react-start/server-entry";
import { app } from "./server/app";

const fetchApi = createInProcessFetch(app.fetch, getRequest);

export default createServerEntry({
  async fetch(request) {
    const context = createRequestContext(request, { fetchApi });
    const response = await handler.fetch(request, { context });
    return withSecurityHeaders(response, context.nonce);
  },
});
