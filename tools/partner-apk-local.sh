#!/usr/bin/env bash
# The partner APK from the agent host, BY HAND ONLY (docs/how-to/partner-apk.md, "From the agent host"):
# the partner APK of the newest production commit, checked, as a DRAFT release in the private repository
# MWest2020/bazibo-partner-releases. Never published: only Mark publishes a partner release.
#
# The one automatic path is the workflow .github/workflows/partner-apk.yml (after every promote). On
# 12 Dec 2026 this script, then run every 15 minutes by the timer bazibo-partner-apk.timer, raced that
# workflow: it published partner-2026-12-12T001400Z as Latest while the workflow made a draft of the
# same tag. The timer is disabled since, and without --by-hand this script does nothing.
#
#   tools/partner-apk-local.sh --by-hand [--dry-run]
#
# For when the workflow cannot (GitHub down, the token gone). Run from a checkout of main. Each run:
#   1. one run at a time (flock); none while another Gradle build runs on the host;
#   2. the newest prod/* tag: what bazibo.nl runs now. versionCode and versionName from the tag time,
#      as in partner-apk.yml; the release tag partner-<prod tag time>, the same name the workflow uses;
#   3. nothing when any release (draft or published) with that tag exists, or when the code is not
#      above the last partner release's (Android only updates in place to a higher code);
#   4. tools/build-partner-apk.sh with the partner key from ~/.config/bubbels/ (all its checks:
#      check-no-test-build, aapt badging, the permission allowlist, dexdump, the certificate), then a
#      draft with both files, their digests compared; a second release with the tag (a race): ours goes;
#   5. a ping to Mark (ratatoskr, IDENT=odin CHAN=general) with the link and the checksum.
# PARTNER_NAME (the name in Over Bazibo) from the environment, for example
# ~/.config/bubbels/partner-apk.env. PARTNER_APK_PING=off: no ping (a test run). RELEASES_REPO,
# BAZIBO_PARTNER_STATE: another repository or state directory (a test run). Never prints a password.
set -euo pipefail

TOOLS=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
RELEASES_REPO=${RELEASES_REPO:-MWest2020/bazibo-partner-releases}
# the partner key's certificate (docs/how-to/partner-apk.md); a public fact, not a secret
PARTNER_CERT=60:B3:4C:98:DA:47:AC:4E:4C:6A:47:5F:4E:33:75:42:DC:29:78:45:24:D2:59:56:B5:8F:30:67:40:CB:ED:00
STATE=${BAZIBO_PARTNER_STATE:-$HOME/.local/state/partner-apk}
PARTNER_NAME=${PARTNER_NAME:-}
MAX_TRIES=3
DRY=false
BY_HAND=false
for a in "$@"; do
  case "$a" in
    --dry-run) DRY=true ;;
    --by-hand) BY_HAND=true ;;
    *) echo "usage: tools/partner-apk-local.sh --by-hand [--dry-run]" >&2; exit 2 ;;
  esac
done
if ! $BY_HAND; then
  echo "$(date -u +%FT%TZ) the workflow partner-apk.yml makes the partner drafts; this host only with --by-hand (docs/how-to/partner-apk.md)"
  exit 0
fi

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
# a draft of ours left by a run that stopped halfway (the APK never fully uploaded): away with it; a
# finished draft of ours (both files there) counts as a release below
jq -r --arg t "$tag" '.[] | select(.tag_name == $t and .draft and ((.body // "") | contains("tools/partner-apk-local.sh")) and ([.assets[] | select(.name == "bazibo-partner.apk" and .state == "uploaded")] | length == 0)) | .id' <<< "$releases" |
  while read -r id; do
    log "removing the unfinished draft $id of $tag"
    $DRY || gh api -X DELETE "repos/$RELEASES_REPO/releases/$id" > /dev/null
  done
$DRY || releases=$(gh api "repos/$RELEASES_REPO/releases?per_page=100")
# any release with the tag, a draft too (the workflow's, or a finished one of ours): done; never a second one
any=$(jq --arg t "$tag" '[.[] | select(.tag_name == $t and ((.draft and ((.body // "") | contains("tools/partner-apk-local.sh")) and ([.assets[] | select(.name == "bazibo-partner.apk" and .state == "uploaded")] | length == 0)) | not))] | length' <<< "$releases")
if [ "$any" -gt 0 ]; then
  log "$tag has a release already ($any): nothing to do"; echo "exists" > "$STATE/done/$tag"; exit 0
fi
min=$(jq '[.[] | (.body // "") | (capture("versionCode: (?<c>[0-9]+)")? | .c | tonumber)] | max // 0' <<< "$releases")
if [ "$code" -le "$min" ]; then
  log "$prod: code $code is not above the last partner release's $min: nothing to build"
  echo "code $code <= $min" > "$STATE/done/$tag"; exit 0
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

A DRAFT, built by hand on the agent host by tools/partner-apk-local.sh: only Mark sees it. Publish it only after the contract and the payment (docs/how-to/partner-apk.md in MWest2020/bazibo). Not right: leave it a draft or delete it.

Verify: \`sha256sum -c SHA256SUMS\`
EOF
# look again (the build took minutes): the workflow may have made its draft meanwhile
n=$(gh api "repos/$RELEASES_REPO/releases?per_page=100" --jq "[.[] | select(.tag_name == \"$tag\")] | length")
if [ "$n" != 0 ]; then
  log "$tag got a release while this built: nothing to do"; echo "exists" > "$STATE/done/$tag"; rm -f "$STATE/tries/$tag"; exit 0
fi
# a draft, never published here: only Mark publishes a partner release
gh release create "$tag" --repo "$RELEASES_REPO" --draft --target main --title "Bazibo partner $name" \
  --notes-file "$out/notes.md" "$out/bazibo-partner.apk" "$out/SHA256SUMS" > /dev/null || fail "release upload"
after=$(gh api "repos/$RELEASES_REPO/releases?per_page=100")
mine=$(jq -r --arg t "$tag" '[.[] | select(.tag_name == $t and .draft and ((.body // "") | contains("tools/partner-apk-local.sh")))] | max_by(.id) | .id // empty' <<< "$after")
[ -n "$mine" ] || fail "the draft is missing"
keep=$(jq -r --arg t "$tag" '[.[] | select(.tag_name == $t)] | min_by(.id) | .id' <<< "$after")
if [ "$keep" != "$mine" ]; then
  # another release with this tag came first: the oldest stays (the workflow keeps the oldest too), ours goes
  gh api -X DELETE "repos/$RELEASES_REPO/releases/$mine" > /dev/null || fail "could not remove the second draft $mine of $tag"
  log "$tag got a second release meanwhile: our draft $mine removed"
  echo "exists" > "$STATE/done/$tag"; exit 0
fi
got=$(gh api "repos/$RELEASES_REPO/releases/$mine" --jq '.assets[] | select(.name == "bazibo-partner.apk") | .digest')
if [ "$got" != "sha256:$sum" ]; then
  gh api -X DELETE "repos/$RELEASES_REPO/releases/$mine" > /dev/null || log "could not remove the draft $mine with the wrong digest"
  fail "uploaded digest $got is not sha256:$sum"
fi
url=$(gh api "repos/$RELEASES_REPO/releases/$mine" --jq 'select(.draft) | .html_url')
[ -n "$url" ] || fail "not a draft"
echo "$url" > "$STATE/done/$tag"
rm -f "$STATE/tries/$tag"
# keep only the newest few builds
find "$STATE/out" -mindepth 1 -maxdepth 1 -type d -name 'partner-*' | sort | head -n -3 | xargs -r rm -rf
log "draft $url ($sum)"
ping_mark "Partner-APK $name (na de promote $prod) als concept klaar, alleen jij ziet het; uitgeven = Publish release: $url SHA-256 $sum"
