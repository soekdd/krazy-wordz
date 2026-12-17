#!/usr/bin/env bash
# Installed outside the release tree as the SSH key's forced command.
set -euo pipefail
[[ ${SSH_ORIGINAL_COMMAND:-} =~ ^deploy\ ([0-9a-f]{40})$ ]] || exit 64
sha=${BASH_REMATCH[1]}
export PATH="$HOME/.nvm/versions/node/v24.12.0/bin:/usr/local/bin:/usr/bin:/bin"
root=/opt/krazy-wordz
cd "$root"
exec 9>.deploy.lock
flock -w 60 9
test -r config.ini
pm2 describe Krazy-Wordz >/dev/null
mkdir -p releases
release=$(mktemp -d "$root/releases/$sha.XXXXXXXX")
tar xzf - --no-same-owner --no-same-permissions -C "$release"
cd "$release"
test -s dist/index.html
ln -s "$root/config.ini" config.ini
npm ci --omit=dev --ignore-scripts --no-audit --no-fund
node --check server.js
port=$(node --input-type=module -e 'import { port } from "./server-config.js"; console.log(port)')
[[ $port =~ ^[0-9]+$ ]]
cd "$root"

if [[ -L server.js ]]; then
  previous=$(readlink server.js)
else
  previous="$root/server.before-deploy.js"
  cp -n server.js "$previous"
fi
activate() {
  ln -s "$1" "$root/.server-$$" || return 1
  mv -Tf "$root/.server-$$" "$root/server.js" || return 1
  pm2 restart Krazy-Wordz
}
healthy() {
  for attempt in {1..20}; do
    if curl -fsS --max-time 2 "http://127.0.0.1:$port/" | cmp -s - "$release/dist/index.html"; then
      return 0
    fi
    sleep 1
  done
  return 1
}
if ! activate "$release/server.js" || ! healthy; then
  echo "Deployment failed, restoring previous server" >&2
  activate "$previous"
  exit 1
fi
echo "Deployed $sha"
# Retain the running release and its immediate predecessor.
for dir in "$root"/releases/*; do
  [[ -d $dir && ${dir##*/} =~ ^[0-9a-f]{40}\.[a-zA-Z0-9]{8}$ ]] || continue
  [[ $dir == "$release" || $dir/server.js == "$previous" ]] || rm -rf -- "$dir"
done
