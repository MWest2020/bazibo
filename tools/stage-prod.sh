#!/bin/sh
# Stages web/ for production on Cloudflare Pages (project bazibo-prod), used by
# .github/workflows/promote.yml. The app's files are copied unchanged (never the test build:
# promote checks with tools/check-no-test-build.mjs); only two files that Cloudflare Pages reads,
# and never serves, are added:
#   _headers    the security headers bazibo.nl's Plesk sends today (read 7 Dec 2026), on every address,
#               so moving bazibo.nl to this project changes none of them: HSTS, nosniff, X-Frame-Options
#               DENY, Referrer-Policy, Permissions-Policy (camera and microphone only for the page itself:
#               Voortgang overzetten's QR and Papegaai) and the CSP of index.html's meta plus
#               frame-ancestors 'none' (which a meta CSP cannot carry; tests/no-gh-pages.test.js keeps it
#               equal to the meta). And X-Robots-Tag: noindex on the project's own *.pages.dev addresses only. They are a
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
csp=$(sed -n 's/.*http-equiv="Content-Security-Policy" content="\([^"]*\)".*/\1/p' "$src/index.html" | head -1)
[ -n "$csp" ] || { echo "stage-prod: no CSP meta in $src/index.html" >&2; exit 1; }
{
  printf '/*\n'
  printf '  Strict-Transport-Security: max-age=31536000\n'
  printf '  X-Content-Type-Options: nosniff\n'
  printf '  X-Frame-Options: DENY\n'
  printf '  Referrer-Policy: strict-origin-when-cross-origin\n'
  printf '  Permissions-Policy: accelerometer=(), camera=(self), geolocation=(), gyroscope=(), magnetometer=(), microphone=(self), payment=(), usb=()\n'
  printf "  Content-Security-Policy: %s; frame-ancestors 'none'\n" "$csp"
  printf '\nhttps://%s.pages.dev/*\n  X-Robots-Tag: noindex, nofollow\n\nhttps://:version.%s.pages.dev/*\n  X-Robots-Tag: noindex, nofollow\n' "$project" "$project"
} > "$out/_headers"
"$tools/cf-redirects.sh" "$out"
