#!/bin/sh
# Stages web/ for the acceptance site on Cloudflare Pages (bazibo-accept.pages.dev and the PR
# previews), used by .github/workflows/ci.yml. The app's files are copied unchanged; only files
# that Cloudflare Pages reads, or that keep the copy out of search engines, are added:
#   robots.txt  replaced: nothing may be crawled (production's own robots.txt allows everything);
#   _headers    X-Robots-Tag: noindex on every response;
#   _redirects  every .html page served at its own address (a 200 rewrite). Without it Pages answers
#               /x/index.html with a 308 to /x/, the service worker precaches that redirect, and
#               from then on a link to a parents' page fails (net::ERR_FAILED; seen 1 Dec 2026).
#               GitHub Pages and bazibo.nl do not redirect, so production needs none of this.
# Usage: tools/stage-accept.sh <out dir>
set -eu
out=${1:?usage: tools/stage-accept.sh <out dir>}
cd "$(dirname "$0")/.."
rm -rf "$out"
cp -R web "$out"
printf '# The acceptance copy of Bazibo (bazibo-accept.pages.dev): never crawled. The real site is bazibo.nl.\nUser-agent: *\nDisallow: /\n' > "$out/robots.txt"
printf '/*\n  X-Robots-Tag: noindex, nofollow\n' > "$out/_headers"
: > "$out/_redirects"
(cd "$out" && find . -name '*.html' | sed 's|^\./||' | sort) | while read -r f; do
  case "$f" in
    index.html) pretty=/ ;;
    */index.html) pretty="/${f%index.html}" ;;
    *) pretty="/${f%.html}" ;;
  esac
  printf '/%s %s 200\n' "$f" "$pretty" >> "$out/_redirects"
done
