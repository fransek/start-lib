#!/usr/bin/env bash
# The dev server on the local Postgres, with no cloud services, for working
# offline.
#
#   pnpm dev:local           # start (or keep) the database, then the server
#
# It serves on 3100, and the database keeps its data until
# `pnpm db:local:down`.
set -euo pipefail

cd "$(dirname "$0")/.."

bash scripts/local-db.sh up
DATABASE_URL="$(bash scripts/local-db.sh url)"
export DATABASE_URL

source scripts/local-env.sh

exec pnpm exec vite dev --port "$PORT" --strictPort
