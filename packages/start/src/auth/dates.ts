/**
 * The session as it crosses `/api/session`: the user, and which of their
 * fields were `Date`s on the server, so the browser can make them `Date`s
 * again. JSON leaves them strings, and only the server knows which fields a
 * plugin typed as dates (the admin plugin's `banExpires`, say).
 */
export type SerializedSession<TUser> = { user: TUser; dates: string[] };

/** The user, with the names of their `Date` fields, for `reviveSession`. */
export function serializeSession<TUser extends object>(
  user: TUser,
): SerializedSession<TUser> {
  const dates = Object.entries(user)
    .filter(([, value]) => value instanceof Date)
    .map(([key]) => key);
  return { user, dates };
}

/** The user `serializeSession` sent, with its dates back as `Date`s. */
export function reviveSession<TUser extends object>({
  user,
  dates,
}: SerializedSession<TUser>): TUser {
  const revived: Record<string, unknown> = {
    ...(user as Record<string, unknown>),
  };
  for (const key of dates) {
    const value = revived[key];
    if (typeof value === "string") revived[key] = new Date(value);
  }
  return revived as TUser;
}
