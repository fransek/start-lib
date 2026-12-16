import { waitUntil } from "@vercel/functions";
import type { Auth, BetterAuthOptions } from "better-auth";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { createAuthMiddleware, isAPIError } from "better-auth/api";
import { deleteSessionCookie } from "better-auth/cookies";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import plugins from "virtual:@fransek/start/auth-plugins";
import { schema } from "../app/db-schema";
import type { AuthPlugins } from "../app/register";
import { db } from "../db/db";
import { canSendEmail, isEmailDelivered, sendEmail } from "../email/email";
import { serverEnv } from "../env/server";
import { log } from "../log/log";
import { redis } from "../redis/redis";
import { authBaseURL, baseURL, trustedOrigins } from "../security/origins";
import {
  RESET_TOKEN_TTL_SECONDS,
  SESSION_COOKIE_CACHE_SECONDS,
  VERIFICATION_EMAIL_INTERVAL_SECONDS,
} from "./constants";
import {
  existingAccountEmail,
  resetPasswordEmail,
  verificationEmail,
} from "./emails";
import { redisSecondaryStorage } from "./secondary-storage";
import { allowOncePer } from "./throttle";

/**
 * What the sign-in page may offer, worked out from the environment so a fork
 * runs with none of the optional variables set and gains each feature as its
 * variables are added.
 */
export const authFeatures = {
  /** Off where the reset link would go nowhere: production without email. */
  passwordReset: canSendEmail,
  /** Only where a real inbox gets the link; see `isEmailDelivered`. */
  emailVerification: isEmailDelivered,
};

const options = {
  baseURL: authBaseURL,
  secret: serverEnv.BETTER_AUTH_SECRET,
  trustedOrigins,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: authFeatures.emailVerification,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: RESET_TOKEN_TTL_SECONDS,
    // Left out where a reset link would go nowhere, which is what turns the
    // feature off: without this function Better Auth refuses
    // `/request-password-reset` itself, rather than minting a token row and
    // reporting a failed send on every call to an endpoint no deployed form
    // offers.
    //
    // Each send's result is dropped: a failure has already reported itself,
    // and answering the request differently would tell the caller whether the
    // address has an account.
    sendResetPassword: authFeatures.passwordReset
      ? async ({ user, url }) => {
          await sendEmail(resetPasswordEmail(user, url));
        }
      : undefined,
    // With verification required, signing up with a taken address answers as
    // if it worked, so the form cannot reveal who has an account. The owner
    // hears about it instead, with a way back in.
    onExistingUserSignUp: async ({ user }) => {
      await sendEmail(existingAccountEmail(user, baseURL));
    },
  },
  emailVerification: {
    // Outside production the link lands in the console, which is enough to
    // try the flow without making it a condition of signing in.
    sendOnSignUp: canSendEmail,
    // An unverified user's sign-in is refused; this mails them a fresh link
    // rather than leaving them stuck with an expired one.
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      // Throttled here rather than per route, so the three ways to ask for a
      // link share one window per address: sign-up, the resend above, and
      // `/send-verification-email`, which needs neither a password nor a
      // session. Better Auth's own limit is per IP and per path, which an
      // attacker who knows the password can spend on one victim's inbox.
      // The link already emailed stays valid, so nobody is left stuck.
      const allowed = await allowOncePer(
        `verification-email:${user.email}`,
        VERIFICATION_EMAIL_INTERVAL_SECONDS,
      );
      if (!allowed) return;

      await sendEmail(verificationEmail(user, url));
    },
  },
  advanced: {
    // Better Auth then sends its emails after responding rather than before,
    // so how long a send takes cannot tell an attacker whether an address has
    // an account. `waitUntil` keeps the Vercel function alive until it ends.
    backgroundTasks: { handler: waitUntil },
  },
  hooks: {
    after: createAuthMiddleware(async (ctx) => {
      // A reset revokes every session but leaves the caller's cookies, and the
      // cookie cache would go on vouching for the revoked one until it
      // expires: a browser that was signed in would still look it for minutes
      // after the reset page sent it to sign in.
      if (ctx.path === "/reset-password" && !isAPIError(ctx.context.returned)) {
        deleteSessionCookie(ctx);
      }
    }),
  },
  rateLimit: {
    // Better Auth's default is on when NODE_ENV is "production", which Vercel
    // sets but `node .output/server/index.mjs` does not, so the production
    // build the end-to-end suite runs would have gone unlimited.
    // Counted in Redis when it is configured, since Better Auth keeps its
    // counts in secondary storage; otherwise in memory, where on Vercel each
    // warm instance counts on its own. See "Security" in the README.
    enabled: true,
  },
  // Verification tokens then live in Redis only, so a Redis flush voids the
  // links already emailed. Sessions are kept in Postgres too; see below.
  secondaryStorage: redis && redisSecondaryStorage(redis),
  session: {
    // With Redis, sessions are read from it but written to Postgres as well,
    // and a lookup Redis misses falls back to the row, so a flush or an
    // eviction does not sign everyone out. Costs a write per sign-in and per
    // daily refresh, not per request. Ignored without Redis.
    storeSessionInDatabase: true,
    // The browser asks for the session on every page load and, once its own
    // cache runs out, on navigation; this answers from a signed cookie
    // instead of the store.
    // The price is revocation lag: a session revoked elsewhere — a password
    // reset, a sign-out on another device — keeps working on a device that
    // holds a cached copy until it expires. Signing out on the device itself
    // clears its copy at once. See "Security" in the README.
    cookieCache: { enabled: true, maxAge: SESSION_COOKIE_CACHE_SECONDS },
  },
  // Otherwise Better Auth prints coloured text of its own, which a log drain
  // cannot search by field or tie to the request it came from.
  logger: {
    log: (level, message, ...args: unknown[]) =>
      log[level](message, args.length > 0 ? { args } : {}),
  },
} satisfies BetterAuthOptions;

// Keep Register in the emitted declarations so an app's plugins extend auth.api.
type Options = typeof options & {
  plugins: [...AuthPlugins, ReturnType<typeof tanstackStartCookies>];
};

/**
 * The Better Auth server instance, behind `/api/auth/*`. The base URL and
 * trusted origins come from the deployment environment, so preview deployments
 * authenticate against themselves rather than production.
 */
export const auth: Auth<Options> = betterAuth<Options>({
  ...options,
  // The cookie bridge needs to run after every application plugin.
  plugins: [...(plugins as AuthPlugins), tanstackStartCookies()],
});
