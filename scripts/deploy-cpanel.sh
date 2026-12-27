#!/bin/bash
set -eo pipefail

# cPanel deployment hooks can inherit Git-specific environment variables.
unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_COMMON_DIR

REPO="$HOME/repositories/fcl-proposals"
APP="$HOME/apps/fcl-proposals"
ACTIVATE="$HOME/nodevenv/apps/fcl-proposals/24/bin/activate"

test -f "$ACTIVATE"
test -f "$APP/.git"
test -f "$APP/.env.production.local"
if git -C "$APP" symbolic-ref -q HEAD >/dev/null; then
  echo "Deployment refused: production must be a detached worktree."
  exit 1
fi

COMMIT="$(git -C "$REPO" rev-parse HEAD)"

# Never overwrite private credentials, uploads, or generated files.
if git -C "$REPO" ls-tree -r --name-only "$COMMIT" |
  grep -E '^([.]env[^/]*(/|$)|[.]local(/|$)|node_modules(/|$)|[.]next(/|$)|tmp(/|$))' >/dev/null; then
  echo "Deployment refused: private or generated files are tracked."
  exit 1
fi

git -C "$APP" checkout --detach --force "$COMMIT"
source "$ACTIVATE"
cd "$APP"

export NODE_ENV=production
npm install --include=dev --no-audit --no-fund
npm run build -- --webpack
npx --no-install drizzle-kit migrate

mkdir -p tmp
touch tmp/restart.txt

echo "Deployment completed successfully."
