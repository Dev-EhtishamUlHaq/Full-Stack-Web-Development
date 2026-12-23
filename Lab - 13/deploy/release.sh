#!/usr/bin/env bash
set -euo pipefail
umask 077

source_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
deployment_dir=${1:?Usage: bash release.sh DEPLOYMENT_DIRECTORY}
cd "$deployment_dir"
deployment_dir=$PWD
test -f .env

exec 9>"$deployment_dir/.deploy.lock"
flock 9
previous=
if [[ -f current-release ]]; then
    read -r previous < current-release
fi

mkdir -p releases
release=$(mktemp -d "$deployment_dir/releases/release.XXXXXXXX")
cp "$source_dir/compose.yaml" "$source_dir/images.env" "$release/"
chmod 600 "$release/images.env"

compose() {
    local directory=$1
    shift
    env -u API_IMAGE -u WEB_IMAGE docker compose --project-name shopnest --env-file "$deployment_dir/.env" \
        --env-file "$directory/images.env" --file "$directory/compose.yaml" "$@"
}

verify() {
    local directory=$1 port
    compose "$directory" up -d --wait --wait-timeout 100 || return
    port=$(compose "$directory" port web 80) || return
    curl --fail --silent --show-error --max-time 10 "http://$port/" >/dev/null || return
    curl --fail --silent --show-error --max-time 10 "http://$port/api/health" >/dev/null || return
    curl --fail --silent --show-error --max-time 10 "http://$port/api/products" >/dev/null
}

if compose "$release" pull api web && verify "$release"; then
    printf '%s\n' "$release" > current-release.next
    mv current-release.next current-release
    compose "$release" ps
    printf 'Deployment checks passed.\n'
    exit 0
fi

printf 'Deployment failed.\n' >&2
compose "$release" logs --tail 80 >&2 || true
if [[ -n "$previous" ]]; then
    if verify "$previous"; then
        printf 'Restored the previous release.\n' >&2
    else
        printf 'Could not restore the previous release.\n' >&2
    fi
else
    compose "$release" down || true
fi
exit 1
