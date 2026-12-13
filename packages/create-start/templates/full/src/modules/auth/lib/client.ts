import { client, invokeRPC } from "@fransek/start/api";

/**
 * The module's loader: which optional sign-in paths the deployment offers. The
 * page calls it through `Auth.loader`.
 */
async function getFeatures() {
  const req = client.api["auth-features"].$get();
  return await invokeRPC(req);
}

export default { getFeatures };
