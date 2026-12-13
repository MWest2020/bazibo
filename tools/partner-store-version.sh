#!/usr/bin/env bash
# The partner APK of a store release (docs/how-to/partner-apk.md; Mark, 13 Dec 2026: "Partner apk moet
# altijd gelijk lopen met de store"): which commit, which version, for .github/workflows/partner-apk.yml.
#
#   tools/partner-store-version.sh <x.y.z> [release=true] [publish=false]   (run in a checkout of main,
#                                                                              with the store/* and prod/* tags)
#
# Prints key=value lines for $GITHUB_OUTPUT: sha, tag, release, publish, code, name, store_code.
#   - the commit: the annotated tag store/<x.y.z>, made at the store submission on the commit the store
#     build came from (docs/release.md); its message has the line `versionCode: <n>`, the store's code;
#   - the release record on main agrees: store/release-notes.md has `## <x.y.z> (version code <n>`;
#   - that commit was on production (a prod/* tag): a store build comes from production;
#   - the partner's versionName is the store's; its versionCode is 1000000 + the store's (1.19.0: 1000022),
#     above every time-based code of before (the highest 497961), so a device with an older partner APK
#     updates in place; the release tag is partner-<x.y.z>.
set -euo pipefail

VERSION=${1:-} RELEASE=${2:-true} PUBLISH=${3:-false}
err() { echo "::error::$*" >&2; exit 1; }
[[ "$VERSION" =~ ^[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}$ ]] || err "the version is x.y.z, not '$VERSION'"
[[ "$RELEASE" =~ ^(true|false)$ && "$PUBLISH" =~ ^(true|false)$ ]] || err "release and publish are true or false"
[ "$PUBLISH" = false ] || [ "$RELEASE" = true ] || err "publish needs release"

ref="refs/tags/store/$VERSION"
[ "$(git cat-file -t "$ref" 2>/dev/null)" = tag ] || err "no annotated tag store/$VERSION: tag the commit of the store build at the submission (docs/release.md, step 3)"
sha=$(git rev-parse --verify "$ref^{commit}")
store_code=$(git for-each-ref --format='%(contents)' "$ref" | sed -n 's/^versionCode: \([1-9][0-9]\{0,5\}\)$/\1/p' | sed -n 1p)
[ -n "$store_code" ] || err "the tag store/$VERSION has no line 'versionCode: <n>' (the store's version code)"
grep -qE "^## ${VERSION//./\\.} \(version code ${store_code}[,)]" store/release-notes.md ||
  err "store/release-notes.md has no '## $VERSION (version code $store_code': the tag and the release record disagree"
prod=$(git tag -l 'prod/*' --points-at "$sha" --sort=-refname | sed -n 1p)
[ -n "$prod" ] || err "store/$VERSION ($sha) was never on production (no prod/* tag): a store build comes from production (docs/release.md)"
code=$((1000000 + store_code))

echo "sha=$sha"
echo "tag=partner-$VERSION"
echo "release=$RELEASE"
echo "publish=$PUBLISH"
echo "code=$code"
echo "name=$VERSION"
echo "store_code=$store_code"
if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then
  echo "### Partner APK $VERSION ($code) from \`$sha\` (store/$VERSION, store version code $store_code; $prod)" >> "$GITHUB_STEP_SUMMARY"
fi
