#!/usr/bin/env bash
# Fails when the full template's committed migrations are out of step with
# src/db/schema.ts, so a schema change can't ship without its migration. On
# drift, drizzle-kit has already written the missing migration: commit it.
set -euo pipefail

cd "$(dirname "$0")/../templates/full"

# drizzle.config.ts refuses to load without a URL, but neither command connects.
export DATABASE_URL="${DATABASE_URL:-postgres://user:password@localhost:5432/postgres}"

pnpm exec drizzle-kit check
pnpm exec drizzle-kit generate

changes="$(git status --porcelain -- drizzle)"
if [ -n "$changes" ]; then
  echo "The full template's migrations don't match src/db/schema.ts:" >&2
  echo "$changes" >&2
  echo "Review and commit the migration drizzle-kit just wrote." >&2
  exit 1
fi
