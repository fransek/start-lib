#!/usr/bin/env bash
# Scaffolds an app with the local @fransek/create-start so you can look at what
# it generates, without publishing anything.
#
# It builds and packs both packages (so only what `files` publishes is used),
# runs the packed CLI, points the app's @fransek/start at the packed tarball
# and installs.
#
# By default the app goes in playground/ in this repository, which git and
# ESLint ignore; its own pnpm-workspace.yaml keeps it out of this workspace.
# Inside this repository the CLI makes no git repository. Scaffolded elsewhere,
# the CLI's own commit is HEAD~1 and the switch to the local @fransek/start HEAD.
#
# Usage: packages/create-start/scripts/scaffold-local.sh [directory] [options] [-- cli options]
#
#   directory                 Where to scaffold
#                             (default: playground/my-start-app in this repository)
#   --pm <pnpm|npm|yarn|bun>  Package manager for the app (default: pnpm)
#   --no-install              Don't install the app's dependencies
#   --skip-build              Reuse the existing dist/ of both packages
#   --dev                     Start the app's dev server at the end
#   -h, --help                Print this help
#
# Anything after `--` goes to the CLI, such as `-- --no-git`.

set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
PM="pnpm"
APP_DIR=""
INSTALL=true
SKIP_BUILD=false
DEV=false
CLI_ARGS=()

while [[ $# -gt 0 ]]; do
  case "$1" in
    --pm) PM="$2"; shift 2 ;;
    --no-install) INSTALL=false; shift ;;
    --skip-build) SKIP_BUILD=true; shift ;;
    --dev) DEV=true; shift ;;
    -h | --help) sed -n '2,25p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; exit 0 ;;
    --) shift; CLI_ARGS=("$@"); break ;;
    -*) echo "Unknown option: $1 (pass CLI options after --)" >&2; exit 1 ;;
    *) APP_DIR="$1"; shift ;;
  esac
done

case "$PM" in
  pnpm | npm | yarn | bun) ;;
  *) echo "Unknown package manager: $PM" >&2; exit 1 ;;
esac
command -v "$PM" >/dev/null || { echo "$PM is not installed" >&2; exit 1; }

step() { printf '\n\033[1;36m==> %s\033[0m\n' "$*"; }

APP_DIR="${APP_DIR:-$REPO_ROOT/playground/my-start-app}"
mkdir -p "$(dirname "$APP_DIR")"
APP_DIR="$(cd "$(dirname "$APP_DIR")" && pwd)/$(basename "$APP_DIR")"

if [[ -e $APP_DIR && -n "$(ls -A "$APP_DIR")" ]]; then
  read -r -p "$APP_DIR already exists. Delete it and scaffold again? [y/N] " answer
  [[ $answer =~ ^[Yy] ]] || exit 1
  rm -rf "$APP_DIR"
fi

PACK_DIR="$(mktemp -d "${TMPDIR:-/tmp}/create-start-packs.XXXXXX")"
trap 'rm -rf "$PACK_DIR/cli"' EXIT

if [[ $SKIP_BUILD == false ]]; then
  step "Building the packages"
  pnpm --dir "$REPO_ROOT" build
fi

step "Packing @fransek/start and @fransek/create-start"
pnpm --dir "$REPO_ROOT/packages/start" pack --pack-destination "$PACK_DIR" >/dev/null
pnpm --dir "$REPO_ROOT/packages/create-start" pack --pack-destination "$PACK_DIR" >/dev/null
START_TGZ="$(ls "$PACK_DIR"/fransek-start-[0-9]*.tgz)"
CLI_TGZ="$(ls "$PACK_DIR"/fransek-create-start-*.tgz)"
echo "$START_TGZ"
echo "$CLI_TGZ"

step "Scaffolding with the packed CLI"
mkdir -p "$PACK_DIR/cli"
tar -xzf "$CLI_TGZ" -C "$PACK_DIR/cli"
# Installing waits until the app depends on the local @fransek/start.
(cd "$(dirname "$APP_DIR")" &&
  node "$PACK_DIR/cli/package/dist/index.js" "$(basename "$APP_DIR")" \
    --yes --no-install --package-manager "$PM" ${CLI_ARGS[@]+"${CLI_ARGS[@]}"})

step "Pointing @fransek/start at the packed tarball"
node -e '
  const fs = require("node:fs");
  const [file, tarball] = process.argv.slice(1);
  const pkg = JSON.parse(fs.readFileSync(file, "utf8"));
  console.log(`${pkg.dependencies["@fransek/start"]} -> file:${tarball}`);
  pkg.dependencies["@fransek/start"] = `file:${tarball}`;
  fs.writeFileSync(file, JSON.stringify(pkg, null, 2) + "\n");
' "$APP_DIR/package.json" "$START_TGZ"

cd "$APP_DIR"
OWN_GIT=false
if [[ "$(git rev-parse --show-toplevel 2>/dev/null)" == "$APP_DIR" ]] && git rev-parse --verify --quiet HEAD >/dev/null; then
  git commit --quiet --no-verify -am "Use the local @fransek/start"
  OWN_GIT=true
fi

if [[ $INSTALL == true ]]; then
  step "Installing dependencies with $PM"
  "$PM" install
fi

run() {
  case "$PM" in
    npm | bun) echo "$PM run $*" ;;
    *) echo "$PM $*" ;;
  esac
}

printf '\n\033[1;32m✔ Scaffolded %s\033[0m\n\n' "$APP_DIR"
find . \( -name node_modules -o -name .git \) -prune -o -type f -print | sed 's|^\./|  |' | sort

echo
echo "Have a look:"
echo "  cd ${APP_DIR#"$REPO_ROOT"/}"
[[ $OWN_GIT == true ]] && echo "  git show --stat HEAD~1     # what the CLI generated"
echo "  $(run typecheck)"
echo "  $(run build)"
echo "  $(run dev)"
echo
echo "Packed tarballs: $PACK_DIR"

if [[ $DEV == true ]]; then
  step "Starting the dev server (Ctrl+C to stop)"
  exec $(run dev)
fi
