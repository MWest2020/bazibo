# The partner APK

A hardware partner wants Bazibo preloaded on its devices, which have **no Google Play and no Google
Play services**. Mark's decisions (chat, 9 Dec 2026): an APK, kept private ("ik denk apk prive"),
built automatically, and released only by him ("heb ik dan controle over de uitgifte?"); it must
work without Google Play ("dit moet zonder google playstore he?"); and once the contract is signed
and paid, the partner version has everything: "dan geen unlock: die partner versie heeft alles".

So the partner APK is the Android app with the **full version built in**: every game open from the
first start, no offer, no code entry, no purchase, no Google library of any kind.

**It follows the store.** Mark, 13 Dec 2026 (mail 1a26eed86fc91325, answering partner-releases#4):
"Partner apk moet altijd gelijk lopen met de store". So there is one partner APK per store release:
the same version name (1.19.0), built from exactly the commit of the store build, published in the
private repository when Google Play has published that version. Nothing is built between store
releases: a promote of bazibo.nl no longer makes a partner APK (from 9 to 12 Dec 2026 every promote
made one, a draft for Mark to publish; [what changed](#13-dec-2026-the-partner-apk-follows-the-store)).

The page for the partner itself (what Bazibo is, the privacy promise, preloading, updates, support)
is its own document, [Bazibo for hardware partners](partner-apk-partner.md), in Dutch and English.

**Tested how**: by the checks below and on an Android emulator without Google APIs in CI (AOSP
`default` image, API 34): installed, started, the home screen, Settings and Over Bazibo read by taps.
Not yet on a real device of the partner: ask Mark or the partner to try an APK on one of their devices
before they preload it.

## What is in it, and what is not

| | Google Play app | Partner APK |
| --- | --- | --- |
| Gradle flavour | `play` | `partner` |
| Package | `work.westerweel.bazibo` | `work.westerweel.bazibo.partner` (never collides with the Play install) |
| App name | Bazibo | Bazibo |
| versionName | the store's, e.g. `1.19.0` | the same |
| versionCode | the store's, e.g. `22` | 1000000 + the store's, e.g. `1000022` |
| Signed with | the upload key (Google re-signs with the app signing key) | the partner key (below) |
| Web bundle | `web/` of the store release's commit | the same commit's `web/`, byte for byte, except `js/partner-build.js` |
| Full version | Google Play purchase, or a Bazibo code | built in |
| cordova-plugin-purchase, Play Billing | yes | no: not in the APK at all |
| Google Play services, Firebase | (Play Billing brings parts of them) | none |
| Permissions | internet, camera, microphone, Play billing | internet, camera, microphone |
| minSdk | 24 (Android 7.0) | 24 (Android 7.0) |

How the full version is built in:

- `web/js/partner-build.js` is `export const PARTNER_BUILD = null;` in `web/`, so on bazibo.nl, in
  the Play app and in the iOS app. `tools/check-no-test-build.mjs` fails a build that ships with
  anything else there (npm test, ci.yml, the fastlane build lane, ios.yml), and
  `tests/partner-build.test.js` proves it.
- `tools/build-partner-apk.sh` writes the partner's own copy,
  `export const PARTNER_BUILD = { full: true, name: "<partner>", … };`, into the partner flavour's
  assets (`android/app/src/partner/assets/public/js/`, gitignored), which override the main assets
  in that flavour only. It is a build-time constant: nothing a user can set turns it on.
- `unlock.js` honours it only inside the Android app (`partnerFullOn`: the flag and the Capacitor
  bridge on Android). Then `main.js` uses the adapter `fullBuiltIn` (owned from the first moment,
  nothing cached, nothing asked of a store), hides the full-version block in Settings and every
  `data-sales` text, and adds one line under Over Bazibo: "Partnerversie voor <naam>: alle spellen
  zijn open." (the name from the build; without one, "Partnerversie: alle spellen zijn open.").
  That line makes a copy that turns up elsewhere traceable (below, [one APK per
  partner](#one-apk-per-partner)).
- The smoke part `partner` (`tests/smoke.py partner`) runs a stand-in partner app in Chromium:
  every game's first screen with nothing locked, nothing to buy, the About line, no request outside
  the app, no page error; the same file on the website opens nothing.

The Play build is untouched: with the flavours added, `bundlePlayRelease` gives the same AAB, byte
for byte, as `bundleRelease` did before (checked on 9 Dec 2026, SHA-256 `def6ff83…c12e` both).

## The key

The partner APK is signed with its own key, because Play App Signing keeps the Play app's signing
key with Google; a self-built APK can never carry that signature. Same key, every release: then
the partner's devices update in place.

- keystore: `~/.config/bubbels/partner-release.jks` on the agent host (alias `partner`, PKCS12,
  RSA 4096, valid until 2054), made 9 Dec 2026;
- Gradle properties: `~/.config/bubbels/partner-keystore.properties` (mode 600: `storeFile`,
  `storePassword`, `keyAlias`, `keyPassword`; the password is 40 random letters and digits, the same
  for store and key as PKCS12 wants); `build.gradle` reads
  `$BAZIBO_PARTNER_KEYSTORE_PROPERTIES`, else that file;
- backup: OpenBao KV v2 at `kv/bubbels/partner-release` (fields `keystore_b64`, `store_password`,
  `key_alias`, `key_password`), also in the nightly OpenBao snapshot;
- in GitHub: the environment `partner` of MWest2020/bazibo (deployment branch `main` only, so no
  branch or pull request can read them): `PARTNER_KEYSTORE_B64`, `PARTNER_KEYSTORE_PASSWORD`;
- **certificate SHA-256**:
  `60:B3:4C:98:DA:47:AC:4E:4C:6A:47:5F:4E:33:75:42:DC:29:78:45:24:D2:59:56:B5:8F:30:67:40:CB:ED:00`
  (also `PARTNER_CERT` in the workflow; the check refuses an APK signed by anything else).

Never print, commit or mail the keystore or its password. If the key is lost, there is no reset as
with Play: a new key means the partner uninstalls the old app (losing the children's progress on
the device) and installs the new one. Restore it from OpenBao instead.

## One partner APK per store release

`.github/workflows/partner-apk.yml`, run by hand (Run workflow) or with `gh workflow run`, twice per
store release:

1. **At the store submission**, right after the store build is uploaded: tag the commit the store
   build came from and run the workflow with the version (the commands are in
   [docs/release.md](../release.md), step 3). The partner APK is built, checked and tried on the
   emulator, and becomes a **draft** `partner-<version>` in the private repository: problems show up
   while the store still reviews.
2. **When Google Play has PUBLISHED that version** (the store watcher on the agent host sees it): run
   it again with `publish`. The draft is published as **Latest** (made first if there is none). So
   the partner never has a version that Play users do not, and a version Google refuses never reaches
   the partner.

Why at Play's PUBLISHED and not at the submission: "gelijk lopen" means the partner gets what the
store gives, when the store gives it; a version still in review can be refused or changed. The App
Store does not hold it back: the partner's devices are Android.

### One APK per partner

Mark, 15 Dec 2026 (partner-releases#2, the option "naam": "4. Is ok"): every partner gets an APK of
its own, with its name in Over Bazibo, so a copy that turns up somewhere can be traced to the partner
it was made for. Nothing is locked: the APK works on any device, reads nothing of the child and sends
nothing. The list of partners (`partners.json`) and the record of every APK made (`ledger.csv`) are
in the private repository `MWest2020/bazibo-partner-releases`, never here; its README says how to add a
partner and how to trace a copy. The workflow reads the list at every run and masks the partners in
this public repository's logs.

What the workflow does:

1. **Which commit, which version** (`tools/partner-store-version.sh`). The input `version` (x.y.z)
   names the annotated tag `store/<version>`, made at the submission on the commit of the store build,
   with the line `versionCode: <n>` (the store's version code) in its message. The tag must agree with
   the release record on main (`store/release-notes.md` has `## <version> (version code <n>`), and its
   commit must be a production commit (a `prod/*` tag), as every store build is. A typo stops the run
   before anything is built.
2. **Version.** versionName = the store's (`1.19.0`); versionCode = 1000000 + the store's (`1000022`):
   higher than every partner APK before (the time-based codes of 9 to 12 Dec 2026, up to 497961), and
   one higher with every store release, so the partner's devices update in place. The check refuses a
   code that is not above every other published partner release's (drafts are never installed).
3. **Build.** `tools/build-partner-apk.sh`: a throwaway worktree of the store commit, the partner
   flavour from the workflow's own commit laid over it, `npm ci`, cordova-plugin-purchase taken out,
   `npx cap sync android`, the partner's `partner-build.js`, `assemblePartnerRelease`; once per
   active partner of the private list, each with its own name.
4. **Checks** (`tools/check-partner-apk.py`, all must pass): package, label, version, minSdk, not
   debuggable; only the allowed permissions (no `com.android.vending.BILLING`); no class of Play
   Billing, Google Play services, Firebase, Play Core or the purchase plugin in the dex files, and
   nothing in the manifest or `config.xml` naming them; the web bundle equal to the commit's `web/`;
   the v2/v3 signature with exactly the partner certificate.
5. **Emulator, without Google APIs** (an AOSP `default` system image, API 34, WebView 113):
   `tools/partner-emulator.mjs` installs and starts first the debuggable twin (same code, debug
   key), then the signed APK itself: it must still run after 20 s, with no crash and nothing about
   Google Play, billing or Google services in its log, and no buying words on the screen (what the
   screen shows is printed). Then `--ui` reads the screen by taps and swipes, the signed APK too (no
   DevTools needed): the input `expect` (a regular expression, for example a new game:
   `Kamertje|Dots and Boxes`) somewhere on the home screen; in Settings nothing of the full version on
   sale (no Volledige versie tile, no Gratis deel, no button); under Over Bazibo the partner line
   ("Partnerversie: alle spellen zijn open."). Pull requests that touch the partner build run the
   twin the same way (looking for Kamertje, far down the home screen). What every game shows
   (everything open, nothing to buy) is checked in a browser by the smoke part `partner`; `--drive`
   does it in the emulator's WebView over the DevTools protocol, but GitHub's emulator went away
   under it (9 Dec 2026), so CI does not use it. A console error in the app's log is a page error,
   with one exception matched exactly: Capacitor's own "Error injecting safe area CSS: TypeError:
   Cannot read properties of null (reading 'style')", its SystemBars script running before the
   WebView has a page ([ionic-team/capacitor#8530](https://github.com/ionic-team/capacitor/issues/8530);
   our CSS reads only `env(safe-area-inset-*)`), which failed about half the runs (`CAPACITOR_BENIGN` in `tools/partner-log.mjs`).
   The Gradle build tries again (3 tries in all) only when a download fails, such as Maven Central's
   429, and the PR job keeps Gradle's downloads in an Actions cache.
6. **Private output.** This repository is public, and so are its Actions artifacts: nothing of the
   APK is uploaded here. The release `partner-<version>` (title "Bazibo partner <version>", with
   one `bazibo-partner-<partner>.apk` per partner and `SHA256SUMS`, the commit, both version codes and
   the digests in its notes) goes to the **private** repository `MWest2020/bazibo-partner-releases`,
   with a fine-grained token in the secret `PARTNER_RELEASES_TOKEN` (environment `partner`). Before
   the draft is made, every APK is recorded in that repository's `ledger.csv`.
7. **One release per version.** Right before it makes the draft the workflow looks again (the build
   takes minutes), and afterwards it checks that its draft is the only release with that tag and that
   the uploaded APKs have the digests it built. A run for a version that has a draft already does
   nothing (or, with `publish`, publishes it); a published one is never touched.
8. **Publish.** With `publish`: the draft must carry the version code asked for and an APK whose
   digest is the one in its notes (what was built and checked); then it is published and marked
   Latest. No question to Mark: he decided.

Run it with the GitHub CLI (`gh` logged in as MWest2020):

```sh
gh workflow run partner-apk.yml -R MWest2020/bazibo -f version=1.19.0 -f expect='Kamertje|Dots and Boxes'
gh workflow run partner-apk.yml -R MWest2020/bazibo -f version=1.19.0 -f publish=true
```

(With `release=false`: build and check only, nothing in the private repository.)

### The token (one time, by Mark)

GitHub has no API to make a fine-grained token, so Mark makes it once:

1. https://github.com/settings/personal-access-tokens/new
2. Token name `bazibo-partner-releases`, expiration 1 year (or none), resource owner `MWest2020`.
3. Repository access: Only select repositories, `MWest2020/bazibo-partner-releases`.
4. Permissions: Contents Read and write (Metadata read comes with it).
5. Generate, copy, then https://github.com/MWest2020/bazibo/settings/environments, environment
   `partner`, Add environment secret: name `PARTNER_RELEASES_TOKEN`, the token as value.

Without the token the `pick` job stops with "No PARTNER_RELEASES_TOKEN" before anything is built (red run,
in the digest). The token exists since 10 Dec 2026 with Contents read and write, which is all the
workflow needs since 13 Dec 2026 (it no longer opens a `waiting-on-mark` issue, so Issues write is not
needed).

## By hand, when the workflow cannot

The workflow is the one path. If it cannot run (the token gone, Actions down) build the same APK on
the agent host, from a checkout of main with the store tags, the partner key in `~/.config/bubbels/`:

```sh
git fetch -q origin '+refs/tags/store/*:refs/tags/store/*' '+refs/tags/prod/*:refs/tags/prod/*'
eval "$(tools/partner-store-version.sh 1.19.0 | grep -E '^(sha|code|name)=')"
tools/build-partner-apk.sh --sha "$sha" --out "/tmp/partner-$name/<id>" --version-code "$code" --version-name "$name" \
  --partner-name "<name>" --partner-marker "<marker>" \
  --expect-cert 60:B3:4C:98:DA:47:AC:4E:4C:6A:47:5F:4E:33:75:42:DC:29:78:45:24:D2:59:56:B5:8F:30:67:40:CB:ED:00
```

Once per partner, with the id, name and marker from the private repository's `partners.json`, each in
its own directory. Then rename each `bazibo-partner.apk` to `bazibo-partner-<id>.apk` in one directory,
write `SHA256SUMS` over them sorted by name (`printf '%s\n' bazibo-partner-*.apk | LC_ALL=C sort | xargs
sha256sum > SHA256SUMS`), put one `bazibo-partner-<id>.apk SHA-256: <digest>` line per APK in the notes
(the job publish checks them), and record each APK in `ledger.csv` (its README) before it goes anywhere.

Then a release with the same tag, title and notes as the workflow's (`gh release create
partner-<version> --repo MWest2020/bazibo-partner-releases --draft ...`), published only once Play has
published the version. The agent host has no emulator: say so in the notes. The host's old builder
(`tools/partner-apk-local.sh` and the timer `bazibo-partner-apk.timer`, building after every promote)
is gone since 13 Dec 2026.

## History

- **9 Dec 2026**, Mark on the first partner APK: "ja, geef een release uit. wat geautomatiseerd kan
  worden, automatiseren. beter een fout maken, dan alles in eigen handen". The first release,
  `partner-20261209T2324Z` (versionCode 493884), was built on the agent host from main `cbc9eee`
  (production had no `web/js/partner-build.js` yet) and published. From then on every promote of
  bazibo.nl made a partner APK from the production commit, versionCode the minutes since 2026-01-01
  at the `prod/*` tag, versionName that moment (`2026.12.12.0014`).
- **12 Dec 2026, two builders, one tag.** After the promote of `bd01924` both the workflow and the
  host timer built `partner-2026-12-12T001400Z`; the host published it as Latest while the workflow
  made a draft of the same tag and failed. Fixed in #356: the workflow the one path, drafts only, the
  host timer off; the published duplicate (0 downloads) deleted. The question whether to publish was
  partner-releases#4 (default: niet uitgeven).

### 13 Dec 2026: the partner APK follows the store

Mark's answer to that question (mail 1a26eed86fc91325): "Partner apk moet altijd gelijk lopen met de
store". So the partner APK is built per store release, not per promote, with the store's version name,
from the store build's commit, and published when Google Play has published the version (above). The
first is 1.19.0 (versionCode 1000022), from production `e2240ac`, the commit of the store's 1.19.0
(version code 22). The time-based drafts of 10 to 12 Dec 2026 were never published: the one of
partner-releases#4 (`2026.12.12.0014`) was deleted, the other six are titled "SUPERSEDED (never
published)" and stay drafts (Mark may delete them). The published `partner-20261209T2324Z` stays (a
device with it updates in place to 1.19.0). The host's
`tools/partner-apk-local.sh` and the question issue step went.

## Mark's control: who has access to the private repository

The repository is private: a published release reaches nobody until Mark gives someone access. The
full version is built in, so who gets it, and when (the contract, the payment), is Mark's business; the
releases themselves follow the store without asking him (his decision of 13 Dec 2026).

1. A store release: at its submission the partner APK becomes a draft; when Google Play has published
   the version it is published as Latest in
   https://github.com/MWest2020/bazibo-partner-releases/releases.
2. The partner gets **only its own APK**, `bazibo-partner-<partner>.apk`, and its own checksum line
   (`grep ' bazibo-partner-<partner>.apk$' SHA256SUMS > bazibo-partner-<partner>.apk.sha256`), through a
   link with an expiry date (for example Nextcloud with a password and an expiry); no GitHub account
   needed. Never the whole `SHA256SUMS`, and no read access to the private repository: both would name
   every partner.

**Rolling back**: a partner release that is not right: turn it back into a draft (`gh release edit
partner-<version> --repo MWest2020/bazibo-partner-releases --draft=true`) or delete it, so it cannot be
downloaded any more; the previous release is still there (mark it Latest again: `gh release edit
partner-<previous> --repo MWest2020/bazibo-partner-releases --latest`). A device that installed it keeps it until the next APK (a higher
versionCode always installs over it). When Google Play halts or rolls back a store release, do the same
with its partner release; the fix comes with the next store release, as for Play users.

## For the partner (what to send with the APK)

The details are in [Bazibo for hardware partners](partner-apk-partner.md). In short:

- **Preloading**: install its `bazibo-partner-<partner>.apk` as a normal user app in the factory image or by
  `adb install`; check it first: `sha256sum -c bazibo-partner-<partner>.apk.sha256`. It works on Android 7.0 (API 24) and
  later without Google Play or Google Play services. It needs Android System WebView **105 or
  newer** (Chromium 105, 2022: Woordzoeker uses container queries and Planeten `:has()`; DJ-set's
  `color-mix` has a fallback). A device without Google Play gets WebView updates only from its maker,
  so ask the partner for the WebView version in their image. (Code entry, which needs WebView 137
  for Ed25519, is not in the partner APK.)
- **Updates**: a new APK with every Bazibo version in the app stores, with the same version name
  (1.19.0 in the stores is 1.19.0 for the partner); each is signed with the same key and has a higher
  versionCode, so it installs over the old one in place, and the children's progress stays (it is in
  the app's own storage). The partner installs the new APK on its devices (their update channel or a
  new factory image). There is no update check in the app.
- **Everything is open**: no purchase, no code. The partner may not pass the APK on outside its own
  devices (the contract).
- **Privacy**: no ads, no analytics, no trackers, no accounts, no network requests of its own;
  progress stays on the device. The camera (reading a progress QR code) and the microphone (Papegaai)
  only when a child uses them, after a parent's yes; nothing is stored or sent.
- **No modifications and no extra SDKs**: the APK is used as it is; no re-signing, no repackaging,
  no added libraries, analytics or ads. A changed APK is not Bazibo and loses the in-place updates.
- **Support**: hallo@bazibo.nl.

## Open

- The leak risk: a fully open APK that leaks gives anyone the full Bazibo for free. Mark chose on 15
  Dec 2026 (partner-releases#2): [one APK per partner](#one-apk-per-partner) with its name in Over
  Bazibo, plus the contract; no lock on the device.
- The WebView version in the partner's image (105 or newer, above): ask for it.
- The licence: the code is MIT, so the contract's "no passing it on" covers our signed partner build
  and the Bazibo name and brand, not the code.
