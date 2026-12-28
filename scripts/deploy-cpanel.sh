#!/bin/bash
set -euo pipefail
umask 077

# The Namecheap scheduler can start with an empty environment.
if [[ -z ${HOME:-} ]]; then
  export HOME="$(getent passwd "$(id -u)" | cut -d: -f6)"
fi
test -d "$HOME"

app_root="$HOME/apps/fcl-proposals"
deploy_root="$app_root/.cpanel-deploy"
recipient="$HOME/.felix-admin-release/recipient"
url="https://proposals.felixbd.com"
node_bin=/opt/alt/alt-nodejs24/root/usr/bin
repo=GatorAlli/fcl-proposals
asset=cpanel-runtime.tar.gz.cms

unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_COMMON_DIR
if [[ ${1:-} == --latest ]]; then
  remote=$(timeout 25 git ls-remote --exit-code "https://github.com/$repo.git" refs/heads/main)
  commit="${remote%%[[:space:]]*}"
else
  repo_root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
  commit=$(git -C "$repo_root" rev-parse HEAD)
fi
if [[ ! "$commit" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Could not resolve the deployment commit." >&2
  exit 1
fi

test -x "$node_bin/node"
test -r "$app_root/.env.production.local"
test -r "$recipient.key"
mkdir -p "$deploy_root" "$app_root/tmp"
exec 9>"$deploy_root/lock"
flock -w 45 9
if [[ -r "$deploy_root/current/.deployment-commit" ]] &&
  [[ $(< "$deploy_root/current/.deployment-commit") == "$commit" ]]; then
  exit 0
fi

previous=$(readlink "$deploy_root/current" || true)
release=$(mktemp -d "$deploy_root/release.XXXXXXXX")
switched=false

restart_app() {
  touch "$app_root/tmp/restart.txt" || return
  local app_dir workers pid
  app_dir=$(realpath "$app_root") || return
  workers=$(ps -u "$(id -u)" -o pid=,args= | awk -v app="lsnode:$app_dir" \
    '$2 == app || $2 == app "/" { print $1 }') || return
  for pid in $workers; do
    if ! kill -TERM "$pid" 2>/dev/null && kill -0 "$pid" 2>/dev/null; then
      echo "Could not restart app worker $pid." >&2
      return 1
    fi
  done
}

cleanup() {
  local status=$?
  if (( status != 0 )); then
    if $switched; then
      echo "Release failed its startup checks. Restoring the previous app." >&2
      if [[ -n "$previous" ]]; then
        ln -s "$previous" "$release/rollback"
        mv -Tf "$release/rollback" "$deploy_root/current" || return
      else
        rm -f "$deploy_root/current"
      fi
      restart_app || return
    fi
    rm -rf -- "$release"
  fi
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM

download="https://github.com/$repo/releases/download/cpanel-$commit/$asset"
status=$(curl --silent --show-error --location --connect-timeout 8 --max-time 90 \
  --max-filesize 104857600 --output "$release/package.cms" --write-out '%{http_code}' "$download")
case "$status" in
  200) ;;
  404)
    if [[ ${1:-} == --latest ]]; then
      rm -rf -- "$release"
      exit 0
    fi
    echo "No prebuilt release is available for $commit. Check Build for Namecheap in GitHub Actions." >&2
    exit 1
    ;;
  *) echo "GitHub release download failed (HTTP $status)." >&2; exit 1 ;;
esac

digest=$(curl --fail --silent --show-error --max-time 20 \
  "https://api.github.com/repos/$repo/releases/tags/cpanel-$commit" \
  | "$node_bin/node" -e '
    const { assets } = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
    const asset = assets.find(({ name }) => name === process.argv[1]);
    if (!/^sha256:[0-9a-f]{64}$/.test(asset?.digest)) {
      throw new Error("GitHub did not provide a SHA-256 digest for the build.");
    }
    process.stdout.write(asset.digest.slice(7));
  ' "$asset")
printf '%s  %s\n' "$digest" "$release/package.cms" | sha256sum --check --status

echo "Installing prebuilt release $commit"
openssl cms -decrypt -binary -inform DER -in "$release/package.cms" \
  -inkey "$recipient.key" -recip "$recipient.pem" -out "$release/runtime.tar.gz"
tar --no-same-owner --no-same-permissions -xzf "$release/runtime.tar.gz" -C "$release"
rm -f "$release/package.cms" "$release/runtime.tar.gz"
test "$(cat "$release/.deployment-commit")" = "$commit"
test -s "$release/.next/BUILD_ID"
test -s "$release/server.js"

ln -s "$app_root/.env.production.local" "$release/.env.production.local"
ln -s "$app_root/.local" "$release/.local"

(
  cd "$release"
  NODE_ENV=production "$node_bin/node" migrate.cjs
)

ln -s "${release##*/}" "$release/current"
mv -Tf "$release/current" "$deploy_root/current"
switched=true
restart_app

for (( attempt = 0; attempt < 15; attempt++ )); do
  if [[ $(curl --fail --silent --max-time 10 "$url/deploy-check-$commit.txt") == "$commit" ]] &&
    curl --fail --silent --max-time 10 --output /dev/null "$url/?deploy=$commit"; then
    echo "Deployed and verified $commit"
    # Retain the active and previous releases.
    for old_release in "$deploy_root"/release.*; do
      if [[ -d "$old_release" && "$old_release" != "$release" && "${old_release##*/}" != "$previous" ]]; then
        rm -rf -- "$old_release" || echo "Could not remove $old_release" >&2
      fi
    done
    exit 0
  fi
  sleep 3
done

echo "The new release did not pass the live HTTP checks." >&2
exit 1
