#!/bin/sh
# Stages web/ for the acceptance site on Cloudflare Pages (bazibo-accept.pages.dev and the PR
# previews), used by .github/workflows/ci.yml. The app's files are copied unchanged; only files
# that Cloudflare Pages reads, or that keep the copy out of search engines, are added:
#   robots.txt  replaced: nothing may be crawled (production's own robots.txt allows everything);
#   _headers    X-Robots-Tag: noindex on every response;
#   _redirects  every .html page served at its own address (tools/cf-redirects.sh). Production on
#               Cloudflare Pages gets the same (tools/stage-prod.sh); Plesk does not redirect.
# The website's own pages (tools/gen-site.mjs) are written again into the copy with the texts of 'test' flags in.
# One app file is replaced and one added, the test build (Mark, 5 Dec 2026: testers need no code or purchase):
#   js/test-build.js  becomes tools/test-build.on.js: everything unlocked, a badge "Testversie: alles
#               ontgrendeld" and a Settings toggle to lock it again (docs/how-to/test-links.md);
#   css/test-marks.css  added from tools/test-marks.css: the red marks of what 'test' flags show and the bar
#               "Acceptatie — rood = nog niet live" (docs/reference/release-flags.md#red-marks-on-acceptance);
#   sw.js       its cache name gets "-<checksum of test-build.on.js>-test", so a test build never shares
#               a cache name with production, and a change to the test build alone still updates it;
#               its per-file HASHES are written for the staged files (tools/stamp-sw.mjs --hashes).
#               Production never runs this script (promote.yml stages with tools/stage-prod.sh), and
#               tools/check-no-test-build.mjs fails a build that ships with the test build in it.
# Usage: tools/stage-accept.sh <out dir>
set -eu
out=${1:?usage: tools/stage-accept.sh <out dir>}
cd "$(dirname "$0")/.."
rm -rf "$out"
cp -R web "$out"
cp tools/test-build.on.js "$out/js/test-build.js"
# the red marks (Mark, 18 Dec 2026): what a 'test' flag shows gets a red border and a label, the page a thin red bar;
# only a page with TEST_ON links this file (js/test-unlock.js acceptLook, gen-site.mjs --accept)
cp tools/test-marks.css "$out/css/test-marks.css"
# the website's own pages again with the texts of 'test' flags in (tools/gen-site.mjs --accept): they run no script,
# so a site text behind a flag shows here only this way; production never gets this
node tools/gen-site.mjs --accept "$out"
on=$(cat tools/test-build.on.js tools/test-marks.css tools/gen-site.mjs | cksum | cut -d' ' -f1)  # a new badge text or website text alone is a new cache too
sed -i.bak "s/^const VERSION = '\([^']*\)';/const VERSION = '\1-$on-test';/" "$out/sw.js" && rm "$out/sw.js.bak"
grep -q "^const VERSION = '[^']*-test';" "$out/sw.js" || { echo "stage-accept: could not mark the cache name in sw.js" >&2; exit 1; }
printf '# The acceptance copy of Bazibo (bazibo-accept.pages.dev): never crawled. The real site is bazibo.nl.\nUser-agent: *\nDisallow: /\n' > "$out/robots.txt"
# the worker checks every file it caches against HASHES in sw.js: the two files replaced here
# (js/test-build.js, robots.txt) get their own, or its install would stop on them
node tools/stamp-sw.mjs --hashes "$out" > /dev/null
printf '/*\n  X-Robots-Tag: noindex, nofollow\n' > "$out/_headers"
tools/cf-redirects.sh "$out"
