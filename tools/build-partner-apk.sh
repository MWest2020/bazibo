#!/usr/bin/env bash
# Build the partner APK (docs/how-to/partner-apk.md): the partner flavour of the Android app, for a
# hardware partner who preloads Bazibo on devices without Google Play, with the full version built in
# (Mark, 9 Dec 2026: "die partner versie heeft alles").
#
#   tools/build-partner-apk.sh --sha <commit> --out <dir> --version-code <n> --version-name <x> \
#       [--partner-name <name>] [--partner-marker <16 hex>] [--debug]
#
# What it does, in a throwaway git worktree of <commit> (the store release's commit), so this checkout is
# never touched:
#   1. this checkout's partner flavour (android/app/build.gradle, android/app/src/partner/) laid over
#      it: the build tooling comes from the workflow's commit, the web bundle from <commit>, as
#      promote.yml stages production with its own tools;
#   2. npm ci (--ignore-scripts), then cordova-plugin-purchase taken out (the plugin and with it Google Play Billing are
#      not in the partner APK at all, not just unused), then `npx cap sync android`;
#   3. the guard that no test build ships (tools/check-no-test-build.mjs) on what cap sync copied;
#   4. js/partner-build.js for the partner flavour only (android/app/src/partner/assets, gitignored):
#      the full version built in, the partner's name for Over Bazibo (--partner-name, may be empty) and
#      the partner's build id (--partner-marker; the private repository's partners.json);
#   5. Gradle assemblePartnerRelease (signed with the partner key from
#      $BAZIBO_PARTNER_KEYSTORE_PROPERTIES or ~/.config/bubbels/partner-keystore.properties), or
#      assemblePartnerDebug with --debug (the debug key, debuggable: for the emulator test only);
#   6. <out>/bazibo-partner.apk and <out>/SHA256SUMS, then tools/check-partner-apk.py on the APK.
# Never prints a password. Needs Node 22, JDK 21 and the Android SDK (build-tools 36).
set -euo pipefail

TOOLS=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
SHA="" OUT="" CODE="" NAME="" PARTNER="" MARKER="" DEBUG=false CERT=""
while [ $# -gt 0 ]; do
  case "$1" in
    --sha) SHA=$2; shift 2;;
    --out) OUT=$2; shift 2;;
    --version-code) CODE=$2; shift 2;;
    --version-name) NAME=$2; shift 2;;
    --partner-name) PARTNER=$2; shift 2;;
    --partner-marker) MARKER=$2; shift 2;;
    --expect-cert) CERT=$2; shift 2;;
    --debug) DEBUG=true; shift;;
    *) echo "unknown argument: $1" >&2; exit 2;;
  esac
done
[ -n "$SHA" ] && [ -n "$OUT" ] && [ -n "$CODE" ] && [ -n "$NAME" ] || { echo "usage: $0 --sha <commit> --out <dir> --version-code <n> --version-name <x> [--partner-name <name>] [--partner-marker <16 hex>] [--expect-cert <sha256>] [--debug]" >&2; exit 2; }
[[ "$CODE" =~ ^[1-9][0-9]{0,9}$ ]] && [ "$CODE" -le 2100000000 ] || { echo "version code must be 1..2100000000: $CODE" >&2; exit 2; }
[[ "$NAME" =~ ^[0-9A-Za-z.+-]{1,40}$ ]] || { echo "version name: letters, digits, . + - only: $NAME" >&2; exit 2; }
# the name is shown in Over Bazibo; unlock.js accepts the same characters
[[ -z "$PARTNER" || "$PARTNER" =~ ^[[:alnum:]\ .\&\'-]{1,40}$ ]] || { echo "partner name: up to 40 letters, digits, spaces and . & ' - only" >&2; exit 2; }
[[ -z "$MARKER" || "$MARKER" =~ ^[0-9a-f]{16}$ ]] || { echo "partner marker: 16 hex digits" >&2; exit 2; }

mkdir -p "$OUT"
OUT=$(cd "$OUT" && pwd)
WORK=$(mktemp -d "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/bazibo-partner.XXXXXX")
cleanup() { git -C "$TOOLS" worktree remove --force "$WORK/src" > /dev/null 2>&1 || true; rm -rf "$WORK"; }
trap cleanup EXIT

git -C "$TOOLS" worktree add -q --detach "$WORK/src" "$SHA"
SRC="$WORK/src"
[ -f "$SRC/web/js/partner-build.js" ] || { echo "::error::$SHA is from before the partner build (no web/js/partner-build.js): promote a commit that has it first" >&2; exit 1; }

# 1. the partner flavour from this checkout
cp "$TOOLS/android/app/build.gradle" "$SRC/android/app/build.gradle"
rm -rf "$SRC/android/app/src/partner"
mkdir -p "$SRC/android/app/src/partner"
cp "$TOOLS/android/app/src/partner/AndroidManifest.xml" "$SRC/android/app/src/partner/"

# 2. dependencies without the purchase plugin (no install scripts: nothing of theirs runs beside the
#    key), then cap sync; the debuggable twin also lets the emulator test reach its WebView
(cd "$SRC" && npm ci --ignore-scripts --no-audit --no-fund --loglevel=error && npm uninstall --ignore-scripts --no-audit --no-fund --loglevel=error cordova-plugin-purchase)
if [ "$DEBUG" = true ]; then
  node -e 'const f = process.argv[1], fs = require("node:fs"); const c = JSON.parse(fs.readFileSync(f, "utf8")); c.android = { ...c.android, webContentsDebuggingEnabled: true }; fs.writeFileSync(f, JSON.stringify(c, null, 2));' "$SRC/capacitor.config.json"
fi
if grep -q 'cordova-plugin-purchase' "$SRC/package.json"; then echo "::error::cordova-plugin-purchase is still in package.json" >&2; exit 1; fi
(cd "$SRC" && npx cap sync android)

# 3. no test build in what ships
node "$TOOLS/tools/check-no-test-build.mjs" "$SRC/android/app/src/main/assets/public"

# 4. the partner's js/partner-build.js, in the partner flavour's own assets (overrides main's copy)
mkdir -p "$SRC/android/app/src/partner/assets/public/js"
node -e '
  const [file, name, build] = process.argv.slice(1);
  const body = "// Written by tools/build-partner-apk.sh for the partner flavour only (docs/how-to/partner-apk.md).\n" +
    `export const PARTNER_BUILD = { full: true, name: ${JSON.stringify(name)}${build ? `, build: ${JSON.stringify(build)}` : ""} };\n`;
  require("node:fs").writeFileSync(file, body);
' "$SRC/android/app/src/partner/assets/public/js/partner-build.js" "$PARTNER" "$MARKER"

# 5. Gradle
task=assemblePartnerRelease variant=release
if [ "$DEBUG" = true ]; then task=assemblePartnerDebug variant=debug; fi
# Up to 3 tries, again only when dependencies could not be downloaded (Maven Central answering 429 Too
# Many Requests to GitHub's runners, Dec 2026; a 5xx or a timeout): a build or compile error fails at
# once. Gradle keeps what it did download, so a try again fetches only the rest.
for try in 1 2 3; do
  # (pipefail, set above: the pipeline fails when Gradle does)
  if (cd "$SRC/android" && ./gradlew -q --no-daemon "$task" -PbubbelsVersionCode="$CODE" -PbubbelsVersionName="$NAME") 2>&1 | tee "$WORK/gradle.log"; then break; fi
  if [ "$try" = 3 ] || ! grep -qE 'Received status code (429|5[0-9][0-9])|Could not (GET|HEAD) .https?://|Read timed out|Connect timed out|Connection reset|Remote host terminated the handshake' "$WORK/gradle.log"; then
    echo "::error::Gradle failed (try $try of 3)" >&2
    exit 1
  fi
  echo "::warning::Gradle could not download its dependencies (try $try of 3; e.g. Maven Central's 429): again in $((try * 45)) s" >&2
  sleep $((try * 45))
done
apk=$(ls "$SRC/android/app/build/outputs/apk/partner/$variant/"*.apk)
[ "$(echo "$apk" | wc -l)" = 1 ] || { echo "::error::expected one APK, got: $apk" >&2; exit 1; }
case "$apk" in *unsigned*) [ "$DEBUG" = true ] || { echo "::error::the partner APK is unsigned: no partner key (BAZIBO_PARTNER_KEYSTORE_PROPERTIES)" >&2; exit 1; };; esac

# 6. the APK, its checksum, and the checks
cp "$apk" "$OUT/bazibo-partner.apk"
(cd "$OUT" && sha256sum bazibo-partner.apk > SHA256SUMS)
args=(--apk "$OUT/bazibo-partner.apk" --web "$SRC/web" --version-code "$CODE" --partner-name "$PARTNER" --partner-marker "$MARKER")
[ "$DEBUG" = true ] && args+=(--debug)
[ -n "$CERT" ] && args+=(--expect-cert "$CERT")
python3 -I "$TOOLS/tools/check-partner-apk.py" "${args[@]}"
cat "$OUT/SHA256SUMS"
