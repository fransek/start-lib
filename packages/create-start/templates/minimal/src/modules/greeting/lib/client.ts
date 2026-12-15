import { api, resultOf } from "@fransek/start/api";

/** The module's loader: the page calls it through `Greeting.loader`. */
async function getGreeting(name: string) {
  return await resultOf(api.greeting.$get({ query: { name } }));
}

export default { getGreeting };
