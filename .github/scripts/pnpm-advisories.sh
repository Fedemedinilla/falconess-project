#!/usr/bin/env bash
# The published advisories of the pnpm version package.json pins. `pnpm audit` reads the lockfile,
# and pnpm is not in it. Prints one line per advisory and exits 1 if there is any.
#
# It also asks for 10.28.0, which has known advisories: if that one comes back clean, the registry
# changed its answer and a clean result means nothing, so it fails too.
set -euo pipefail

URL=https://registry.npmjs.org/-/npm/v1/security/advisories/bulk

# the advisories of one pnpm version, one per line; fails if the registry does not answer
advisories() {
  curl --fail --silent --show-error --retry 3 --max-time 30 \
    -H "content-type: application/json" -d "{\"pnpm\":[\"$1\"]}" "$URL" |
    jq -r '(.pnpm // [])[] | "\(.severity)  \(.vulnerable_versions)  \(.title)  \(.url)"'
}

pinned=$(jq -r '.packageManager // "" | capture("^pnpm@(?<v>[0-9]+\\.[0-9]+\\.[0-9]+)").v' package.json)
if [ -z "$pinned" ]; then
  echo "::error::package.json does not pin pnpm in packageManager"
  exit 1
fi

control=$(advisories 10.28.0)
if [ -z "$control" ]; then
  echo "::error::the registry reports no advisory for pnpm 10.28.0, which has many: this check no longer works"
  exit 1
fi

found=$(advisories "$pinned")
if [ -n "$found" ]; then
  echo "$found"
  echo "::error::pnpm $pinned has published advisories: raise packageManager in package.json"
  exit 1
fi
echo "pnpm $pinned: no known advisories"
