/**
 * How long a password-reset link stays usable, in seconds. Shortening it is a
 * common hardening step, and the reset email tells the reader the lifetime, so
 * the config and the copy read this one value rather than agreeing by hand.
 */
export const RESET_TOKEN_TTL_SECONDS = 60 * 60;

/**
 * The shortest gap between two verification emails to one address, in seconds.
 * Signing in to an unverified account mails a fresh link, and
 * `/send-verification-email` needs neither a password nor a session, so without
 * this an attacker who knows the password can relay mail from the app's own
 * domain at Better Auth's rate limit — a few hundred an hour from one IP.
 */
export const VERIFICATION_EMAIL_INTERVAL_SECONDS = 60;

/**
 * How long a session read from the cookie cache is trusted, in seconds, and so
 * the longest a revoked session keeps working on a device that cached it. The
 * README's security table quotes it.
 */
export const SESSION_COOKIE_CACHE_SECONDS = 5 * 60;
