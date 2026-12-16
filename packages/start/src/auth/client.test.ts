import { expect, it } from "vitest";
import { authClient } from "../../test/auth-client";
import { getClientUser, signOut } from "./client";

it("reads the session and signs out through the application's client", async () => {
  const user = { id: "1", name: "Ada", email: "ada@example.com" };
  authClient.getSession.mockResolvedValueOnce({ data: { user } });
  expect(await getClientUser()).toEqual(user);
  authClient.signOut.mockResolvedValueOnce({
    data: { success: true },
    error: null,
  });
  expect(await signOut()).toEqual([null, { success: true }]);
  expect(authClient.signOut).toHaveBeenCalledOnce();
});
