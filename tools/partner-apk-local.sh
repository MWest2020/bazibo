#!/usr/bin/env bash
# The partner APK from the agent host (docs/how-to/partner-apk.md, "From the agent host"): after each
# new prod/* tag, the partner APK of that production commit, checked, and PUBLISHED as a release in the
# private repository MWest2020/bazibo-partner-releases (Mark, 9 Dec 2026: "ja, geef een release uit.
# wat geautomatiseerd kan worden, automatiseren"). The active path until the workflow partner-apk.yml
# has its PARTNER_RELEASES_TOKEN; it uses the agent's own gh login instead.
#
#   tools/partner-apk-local.sh [--dry-run]
#
# Run from a checkout of main (the build tooling); the systemd user timer bazibo-partner-apk.timer
# refreshes one and runs this every 15 minutes. Each run:
#   1. one run at a time (flock); none while another Gradle build runs on the host (next tick);
#   2. the newest prod/* tag: what bazibo.nl runs now. versionCode and versionName from the tag time,
#      as in partner-apk.yml; the release tag partner-<prod tag time>, the same name the workflow uses,
#      so the two never make two releases of one promote;
#   3. idempotent: a published release with that tag, or a tag whose code is not above the last
#      partner release's (Android only updates in place to a higher code), is done, and remembered in
#      $STATE/done; a build that fails is retried on the next ticks, three times at most, then Mark is
#      pinged once;
#   4. tools/build-partner-apk.sh with the partner key from ~/.config/bubbels/ (all its checks:
#      check-no-test-build, aapt badging, the permission allowlist, dexdump, the certificate), then the
#      release: a draft first, both files uploaded and their digests compared, then published;
#   5. a ping to Mark (ratatoskr, IDENT=odin CHAN=general) with the link and the checksum.
# PARTNER_NAME (the name in Over Bazibo) from the environment, for example
# ~/.config/bubbels/partner-apk.env, which the service reads. PARTNER_APK_PING=off: no ping (a test
# run). RELEASES_REPO, BAZIBO_PARTNER_STATE: another repository or state directory (a test run).
# Never prints a password.
set -euo pipefail

TOOLS=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
RELEASES_REPO=${RELEASES_REPO:-MWest2020/bazibo-partner-releases}
# the partner key's certificate (docs/how-to/partner-apk.md); a public fact, not a secret
PARTNER_CERT=60:B3:4C:98:DA:47:AC:4E:4C:6A:47:5F:4E:33:75:42:DC:29:78:45:24:D2:59:56:B5:8F:30:67:40:CB:ED:00
STATE=${BAZIBO_PARTNER_STATE:-$HOME/.local/state/partner-apk}
PARTNER_NAME=${PARTNER_NAME:-}
MAX_TRIES=3
DRY=false
[ "${1:-}" = --dry-run ] && DRY=true

mkdir -p "$STATE/done" "$STATE/tries" "$STATE/tmp"
log() { echo "$(date -u +%FT%TZ) $*"; }
ping_mark() {
  log "ping: $1"
  $DRY && return 0
  [ "${PARTNER_APK_PING:-on}" = off ] && return 0
  IDENT=odin CHAN=general "$HOME/ratatoskr/orchestrator/ping.sh" "$1" > /dev/null 2>&1 || log "the ping failed"
}

exec 9> "$STATE/lock"
flock -n 9 || { log "another run holds $STATE/lock"; exit 0; }

git -C "$TOOLS" fetch -q --force origin '+refs/tags/prod/*:refs/tags/prod/*'
prod=$(git -C "$TOOLS" tag -l 'prod/*' --sort=-refname | head -1)
[ -n "$prod" ] || { log "no prod/* tag"; exit 1; }
when=${prod#prod/}
[[ "$when" =~ ^([0-9]{4})-([0-9]{2})-([0-9]{2})T([0-9]{2})([0-9]{2})([0-9]{2})Z$ ]] || { log "unexpected tag $prod"; exit 1; }
iso="${BASH_REMATCH[1]}-${BASH_REMATCH[2]}-${BASH_REMATCH[3]}T${BASH_REMATCH[4]}:${BASH_REMATCH[5]}:${BASH_REMATCH[6]}Z"
code=$(( ($(date -u -d "$iso" +%s) - $(date -u -d 2026-01-01T00:00:00Z +%s)) / 60 ))
name="${BASH_REMATCH[1]}.${BASH_REMATCH[2]}.${BASH_REMATCH[3]}.${BASH_REMATCH[4]}${BASH_REMATCH[5]}"
tag="partner-$when"
sha=$(git -C "$TOOLS" rev-parse --verify "$prod^{commit}")

[ -e "$STATE/done/$tag" ] && exit 0
tries=$(cat "$STATE/tries/$tag" 2>/dev/null || echo 0)
[ "$tries" -lt "$MAX_TRIES" ] || exit 0

releases=$(gh api "repos/$RELEASES_REPO/releases?per_page=100")
published=$(jq --arg t "$tag" '[.[] | select(.tag_name == $t and (.draft | not))] | length' <<< "$releases")
if [ "$published" -gt 0 ]; then
  log "$tag is published already"; echo "published already" > "$STATE/done/$tag"; exit 0
fi
min=$(jq '[.[] | (.body // "") | (capture("versionCode: (?<c>[0-9]+)")? | .c | tonumber)] | max // 0' <<< "$releases")
if [ "$code" -le "$min" ]; then
  log "$prod: code $code is not above the last partner release's $min: nothing to build"
  echo "code $code <= $min" > "$STATE/done/$tag"; exit 0
fi
# a draft of ours left by a run that stopped halfway: away with it (it never reached anyone)
jq -r --arg t "$tag" '.[] | select(.tag_name == $t and .draft and ((.body // "") | contains("tools/partner-apk-local.sh"))) | .id' <<< "$releases" |
  while read -r id; do
    log "removing the unfinished draft $id of $tag"
    $DRY || gh api -X DELETE "repos/$RELEASES_REPO/releases/$id" > /dev/null
  done
if jq -e --arg t "$tag" 'any(.[]; .tag_name == $t and .draft and ((.body // "") | contains("tools/partner-apk-local.sh") | not))' <<< "$releases" > /dev/null; then
  log "$tag has a draft that is not ours (the workflow's?): left for Mark"
  echo "draft by someone else" > "$STATE/done/$tag"; exit 0
fi

# not beside another Gradle build (the host has 10 GB for everything): the next tick tries again
if pgrep -f '[G]radleDaemon|[g]radlew' > /dev/null; then log "another Gradle build runs: next tick"; exit 0; fi

log "building $tag: production $sha ($prod), version $name ($code), partner name '${PARTNER_NAME}'"
if $DRY; then log "dry run: no build, no release"; exit 0; fi
echo $((tries + 1)) > "$STATE/tries/$tag"
out="$STATE/out/$tag"
rm -rf "$out"
fail() {
  log "FAILED ($1), try $((tries + 1)) of $MAX_TRIES"
  if [ $((tries + 1)) -ge "$MAX_TRIES" ]; then
    ping_mark "Partner-APK voor $prod mislukt ($1), $MAX_TRIES keer. Log: $STATE/run.log op de agent-host. Bazibo.nl zelf is niet geraakt."
  fi
  exit 1
}
TMPDIR="$STATE/tmp" "$TOOLS/tools/build-partner-apk.sh" --sha "$sha" --out "$out" --version-code "$code" \
  --version-name "$name" --partner-name "$PARTNER_NAME" --expect-cert "$PARTNER_CERT" || fail "build or check"
sum=$(cut -d' ' -f1 "$out/SHA256SUMS")

cat > "$out/notes.md" <<EOF
Bazibo partner APK, built from production \`$sha\` ($prod). Everything is open; no Google Play.

versionName: $name
versionCode: $code
package: work.westerweel.bazibo.partner
signing certificate SHA-256: $PARTNER_CERT
bazibo-partner.apk SHA-256: $sum
partner name in Over Bazibo: ${PARTNER_NAME:-none}

Checks passed (tools/check-partner-apk.py): package, label, version, minSdk, not debuggable; only the allowed permissions; no Play Billing, Google Play services, Firebase or purchase-plugin classes; the web bundle equal to the commit's \`web/\`; the v2 signature with exactly the partner certificate. Not tried on an emulator (the agent host has none) nor on a real partner device.

Built and published on the agent host by tools/partner-apk-local.sh after the promote (Mark, 9 Dec 2026: "ja, geef een release uit"). This repository is private: only people Mark gives access to see it.

Verify: \`sha256sum -c SHA256SUMS\`
EOF
# a draft first, so a release is never public without both files
gh release create "$tag" --repo "$RELEASES_REPO" --draft --target main --title "Bazibo partner $name" \
  --notes-file "$out/notes.md" "$out/bazibo-partner.apk" "$out/SHA256SUMS" > /dev/null || fail "release upload"
id=$(gh api "repos/$RELEASES_REPO/releases?per_page=20" --jq ".[] | select(.tag_name == \"$tag\" and .draft) | .id" | head -1)
[ -n "$id" ] || fail "the draft is missing"
got=$(gh api "repos/$RELEASES_REPO/releases/$id" --jq '.assets[] | select(.name == "bazibo-partner.apk") | .digest')
[ "$got" = "sha256:$sum" ] || fail "uploaded digest $got is not sha256:$sum"
gh api -X PATCH "repos/$RELEASES_REPO/releases/$id" -F draft=false -f make_latest=true > /dev/null || fail "publish"
url=$(gh api "repos/$RELEASES_REPO/releases/$id" --jq 'select(.draft | not) | .html_url')
[ -n "$url" ] || fail "still a draft after publishing"
echo "$url" > "$STATE/done/$tag"
rm -f "$STATE/tries/$tag"
# keep only the newest few builds
find "$STATE/out" -mindepth 1 -maxdepth 1 -type d -name 'partner-*' | sort | head -n -3 | xargs -r rm -rf
log "published $url ($sum)"
ping_mark "Nieuwe partner-APK $name (na de promote $prod), privé gepubliceerd: $url SHA-256 $sum"
