#!/bin/sh
# Stages web/ for production on Cloudflare Pages (project bazibo-prod), used by
# .github/workflows/promote.yml. The app's files are copied unchanged (never the test build:
# promote checks with tools/check-no-test-build.mjs); only two files that Cloudflare Pages reads,
# and never serves, are added:
#   _headers    X-Robots-Tag: noindex on the project's own *.pages.dev addresses only. They are a
#               mirror; the canonical links already name https://bazibo.nl/. A custom domain
#               (bazibo.nl, once Mark moves it here) gets no noindex, and robots.txt stays
#               production's own, so search engines may read the noindex.
#   _redirects  every .html page served at its own address (tools/cf-redirects.sh).
# The web dir may be another commit's (a rollback to a commit from before this script: promote
# checks that commit out beside its own); the project's name comes from $PAGES_PROJECT.
# Usage: tools/stage-prod.sh <out dir> [web dir, default this checkout's web/]
set -eu
out=${1:?usage: tools/stage-prod.sh <out dir> [web dir]}
tools=$(cd "$(dirname "$0")" && pwd)
src=${2:-$tools/../web}
project=${PAGES_PROJECT:-bazibo-prod}
[ -f "$src/index.html" ] && [ -f "$src/sw.js" ] || { echo "stage-prod: $src is no web dir" >&2; exit 1; }
rm -rf "$out"
cp -R "$src" "$out"
printf 'https://%s.pages.dev/*\n  X-Robots-Tag: noindex, nofollow\n\nhttps://:version.%s.pages.dev/*\n  X-Robots-Tag: noindex, nofollow\n' "$project" "$project" > "$out/_headers"
"$tools/cf-redirects.sh" "$out"
