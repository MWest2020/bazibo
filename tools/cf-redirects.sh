#!/bin/sh
# Writes <dir>/_redirects for Cloudflare Pages: every .html page served at its own address (a 200
# rewrite). Without it Pages answers /x/index.html with a 308 to /x/, the service worker precaches
# that redirect, and from then on a link to a parents' page fails (net::ERR_FAILED; seen 1 Dec 2026).
# Used by tools/stage-accept.sh (acceptance, previews) and tools/stage-prod.sh (production).
# Usage: tools/cf-redirects.sh <staged dir>
set -eu
dir=${1:?usage: tools/cf-redirects.sh <staged dir>}
: > "$dir/_redirects"
(cd "$dir" && find . -name '*.html' | sed 's|^\./||' | sort) | while read -r f; do
  case "$f" in
    index.html) pretty=/ ;;
    */index.html) pretty="/${f%index.html}" ;;
    *) pretty="/${f%.html}" ;;
  esac
  printf '/%s %s 200\n' "$f" "$pretty" >> "$dir/_redirects"
done
