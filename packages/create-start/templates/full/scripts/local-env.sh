# Sourced, not run: the environment the app gets when it runs against the local
# database, shared by `pnpm dev:local` and the servers the end-to-end suite
# starts, which set their own port after it. Expects DATABASE_URL to be set
# already.

export PORT=3100
export BETTER_AUTH_URL="http://localhost:$PORT"
export BETTER_AUTH_SECRET="local-only-secret-not-used-anywhere-else-0123456789"
# Set, so that `.env.local`, which Vite and drizzle.config.ts would otherwise
# read, cannot point the app at a cloud database.
export DATABASE_URL_UNPOOLED="$DATABASE_URL"
# Empty rather than unset, for the same reason: Vite would read the developer's
# `.env.local` into the app, which would then report to PostHog (and, offline,
# try to). A blank key also leaves PostHog out of the build.
export VITE_POSTHOG_KEY=""
export VITE_POSTHOG_HOST=""
export POSTHOG_KEY=""
export POSTHOG_HOST=""
# Blank for the same reason: offline, email goes to the console.
export RESEND_API_KEY=""
export EMAIL_FROM=""
export UPSTASH_REDIS_REST_URL=""
export UPSTASH_REDIS_REST_TOKEN=""
export KV_REST_API_URL=""
export KV_REST_API_TOKEN=""
