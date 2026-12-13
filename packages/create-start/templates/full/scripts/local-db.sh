#!/usr/bin/env bash
# The local Postgres from scripts/compose.yaml, for working offline and for the
# end-to-end suite. It holds two databases: `local` for `pnpm dev:local`, and
# `e2e`, which every run of the suite empties, so a run neither loses the dev
# server's data nor has to stop it. Prints nothing on stdout but what `url`
# asks for, so other scripts can read the URL from it.
#
#   bash scripts/local-db.sh up         # start if stopped, migrate `local`
#   bash scripts/local-db.sh reset-e2e  # start if stopped, empty and migrate `e2e`
#   bash scripts/local-db.sh down       # stop and discard both
#   bash scripts/local-db.sh url [e2e]  # print a connection string
set -euo pipefail

cd "$(dirname "$0")/.."

readonly SERVER="postgres://postgres:postgres@localhost:54329"
# The project is named after the app's directory rather than the compose file's,
# so two apps on one machine get a container each instead of sharing one.
compose=(docker compose -f scripts/compose.yaml --project-directory .)

migrate() {
  # Both: drizzle.config.ts prefers the unpooled URL, which a `.env.local`
  # pulled from Vercel sets to the cloud database.
  DATABASE_URL="$SERVER/$1" DATABASE_URL_UNPOOLED="$SERVER/$1" pnpm exec drizzle-kit migrate >&2
}

case "${1:-}" in
  up)
    "${compose[@]}" up --detach --wait >&2
    migrate local
    ;;
  reset-e2e)
    "${compose[@]}" up --detach --wait >&2
    "${compose[@]}" exec -T postgres psql -q -U postgres -d local \
      -c "drop database if exists e2e with (force)" -c "create database e2e" >&2
    migrate e2e
    ;;
  down)
    # The data lives in tmpfs, so taking the container down discards it.
    "${compose[@]}" down --volumes >&2
    ;;
  url)
    echo "$SERVER/${2:-local}"
    ;;
  *)
    echo "usage: $0 up|reset-e2e|down|url [e2e]" >&2
    exit 2
    ;;
esac
