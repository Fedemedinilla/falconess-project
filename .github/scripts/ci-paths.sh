#!/usr/bin/env bash
# Which conditional jobs of ci.yml a pull request needs (2026-12-11, CI minutes). Reads the PR's
# changed files, one per line, on stdin, and prints GitHub step outputs:
#   sim=true|false  bench and batch-smoke: the race engine, its schema and its content
#   web=true|false  e2e: the page and everything it is built from (every package, the toolchain)
# An empty list (the listing failed) or a change to CI itself runs everything: a doubt never skips
# a check. With LABELS (comma-separated) lacking `balance`, a change to an input of the full
# guardrails (keep the list as balance.yml's push paths) prints a `::notice` that asks for the label;
# the step in ci.yml sends the `key=value` lines to $GITHUB_OUTPUT and echoes the notice.
set -euo pipefail

sim=false
web=false
barandas=false
n=0
while IFS= read -r f; do
  [ -z "$f" ] && continue
  n=$((n + 1))
  case "$f" in
    .github/workflows/ci.yml | .github/scripts/ci-paths.sh) sim=true; web=true ;;
  esac
  case "$f" in
    packages/sim/* | packages/schema/* | packages/content/*) sim=true ;;
  esac
  case "$f" in
    apps/web/* | packages/* | package.json | pnpm-lock.yaml | pnpm-workspace.yaml | .nvmrc | .npmrc | tsconfig.json | tsconfig.base.json) web=true ;;
  esac
  case "$f" in
    packages/content/text/* | packages/content/story/* | packages/content/chat/*) ;;
    packages/sim/* | packages/content/* | packages/rng/* | packages/schema/src/* | apps/cli/src/balance/* | apps/cli/src/balance-barandas.ts | apps/cli/src/policy.ts | apps/cli/src/args.ts | .github/workflows/balance.yml) barandas=true ;;
  esac
done

# the files API lists at most 3000 files: a list that long may be cut, so it runs everything
if [ "$n" -eq 0 ] || [ "$n" -ge 3000 ]; then
  sim=true
  web=true
fi

echo "sim=$sim"
echo "web=$web"

labels=",${LABELS:-},"
if [ "$barandas" = true ] && [[ "$labels" != *",balance,"* ]] && [[ "$labels" != *",balance-adr,"* ]]; then
  echo "::notice title=Barandas completas::Este PR toca entradas de las barandas. Si mueve números de balance, ponele la etiqueta balance para correr la barandas completa antes del merge (sin la etiqueta corre recién en el push a playtest-ui)."
fi
