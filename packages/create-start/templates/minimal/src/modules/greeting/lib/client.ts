import { client, invokeRPC } from "@fransek/start/api";

/** The module's loader: the page calls it through `Greeting.loader`. */
async function getGreeting(name: string) {
  return await invokeRPC(client.api.greeting.$get({ query: { name } }));
}

export default { getGreeting };
