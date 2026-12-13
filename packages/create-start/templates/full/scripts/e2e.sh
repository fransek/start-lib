#!/usr/bin/env bash
# Runs the Playwright suite against the local Postgres in Docker.
#
#   pnpm test:e2e                 # everything
#   pnpm test:e2e e2e/auth.spec.ts --headed
#
# Arguments are passed through to `playwright test`. The suite gets a database
# of its own, emptied first, and Playwright builds the app and serves it on
# ports 3200 and 3201, so it runs beside `pnpm dev:local` without touching it.
# Set E2E_DATABASE_URL to run against a database you manage yourself (CI
# does); Docker is then left alone, and the database is migrated but not wiped.
set -euo pipefail

cd "$(dirname "$0")/.."

# The app's own CLI by path rather than `pnpm exec playwright`, which falls
# back to the first `playwright` on PATH when the package is not installed — on
# WSL that can be a Windows entry under /mnt/c, and it fails with EACCES.
playwright=node_modules/@playwright/test/cli.js
if [[ ! -f "$playwright" ]]; then
  echo "@playwright/test is not installed. Run \`pnpm install\` first." >&2
  exit 1
fi

if [[ -n "${E2E_DATABASE_URL:-}" ]]; then
  DATABASE_URL="$E2E_DATABASE_URL" DATABASE_URL_UNPOOLED="$E2E_DATABASE_URL" pnpm exec drizzle-kit migrate
else
  bash scripts/local-db.sh reset-e2e
  E2E_DATABASE_URL="$(bash scripts/local-db.sh url e2e)"
fi
export E2E_DATABASE_URL

exec node "$playwright" test "$@"
