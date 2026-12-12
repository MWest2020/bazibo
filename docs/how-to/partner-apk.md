# The partner APK

A hardware partner wants Bazibo preloaded on its devices, which have **no Google Play and no Google
Play services**. Mark's decisions (chat, 9 Dec 2026): an APK, kept private ("ik denk apk prive"),
built automatically, and released only by him ("heb ik dan controle over de uitgifte?"); it must
work without Google Play ("dit moet zonder google playstore he?"); and once the contract is signed
and paid, the partner version has everything: "dan geen unlock: die partner versie heeft alles".

So the partner APK is the Android app with the **full version built in**: every game open from the
first start, no offer, no code entry, no purchase, no Google library of any kind. Since Mark's mail of
9 Dec 2026 ("ja, geef een release uit. wat geautomatiseerd kan worden, automatiseren") every promote
builds a new partner APK automatically, as a **draft** release in a private repository: only Mark
publishes it, and it reaches the partner only when Mark gives them access to it (or sends the APK
himself), after the contract and the payment. Since 12 Dec 2026 the workflow below is the one path
that makes these releases ([what happened](#12-dec-2026-two-builders-one-tag)).

The page for the partner itself (what Bazibo is, the privacy promise, preloading, updates, support)
is its own document, [Bazibo for hardware partners](partner-apk-partner.md), in Dutch and English.

**Tested how**: by the checks below and on an Android emulator without Google APIs in CI (AOSP
`default` image, API 34); the releases built on the agent host (below) by the checks only. Not yet
on a real device of the partner: ask Mark or the partner to try the first APK on one of their
devices before they preload it.

## What is in it, and what is not

| | Google Play app | Partner APK |
| --- | --- | --- |
| Gradle flavour | `play` | `partner` |
| Package | `work.westerweel.bazibo` | `work.westerweel.bazibo.partner` (never collides with the Play install) |
| App name | Bazibo | Bazibo |
| Signed with | the upload key (Google re-signs with the app signing key) | the partner key (below) |
| Web bundle | `web/` of the release | `web/` of the production commit, byte for byte, except `js/partner-build.js` |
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
  `export const PARTNER_BUILD = { full: true, name: "<partner>" };`, into the partner flavour's
  assets (`android/app/src/partner/assets/public/js/`, gitignored), which override the main assets
  in that flavour only. It is a build-time constant: nothing a user can set turns it on.
- `unlock.js` honours it only inside the Android app (`partnerFullOn`: the flag and the Capacitor
  bridge on Android). Then `main.js` uses the adapter `fullBuiltIn` (owned from the first moment,
  nothing cached, nothing asked of a store), hides the full-version block in Settings and every
  `data-sales` text, and adds one line under Over Bazibo: "Partnerversie voor <naam>: alle spellen
  zijn open." (the name from the build; without one, "Partnerversie: alle spellen zijn open.").
  That line makes a copy that turns up elsewhere traceable.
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

## The build, automatically, privately

`.github/workflows/partner-apk.yml`:

1. **When.** After every successful run of `promote` (`workflow_run`), and by hand (Run workflow,
   with a production commit or empty for what production runs now, and `release` off to build and
   check only). Only a commit with a `prod/*` tag is built: the partner gets what bazibo.nl runs.
2. **Version.** versionCode = minutes since 2026-01-01 at the production tag (always higher for a
   later promote, a rollback promote too, so the APK updates in place); versionName = that moment,
   for example `2026.12.09.0251`. The check refuses a code that is not above the last partner
   release's.
3. **Build.** `tools/build-partner-apk.sh`: a throwaway worktree of the production commit, the
   partner flavour from the workflow's own commit laid over it, `npm ci`, cordova-plugin-purchase
   taken out, `npx cap sync android`, the partner's `partner-build.js`, `assemblePartnerRelease`.
4. **Checks** (`tools/check-partner-apk.py`, all must pass): package, label, version, minSdk, not
   debuggable; only the allowed permissions (no `com.android.vending.BILLING`); no class of Play
   Billing, Google Play services, Firebase, Play Core or the purchase plugin in the dex files, and
   nothing in the manifest or `config.xml` naming them; the web bundle equal to the commit's `web/`;
   the v2/v3 signature with exactly the partner certificate.
5. **Emulator, without Google APIs** (an AOSP `default` system image, API 34, WebView 113):
   `tools/partner-emulator.mjs` installs and starts first the debuggable twin (same code, debug
   key), then the signed APK itself: it must still run after 20 s, with no crash and nothing about
   Google Play, billing or Google services in its log, and no buying words on the screen (what the
   screen shows is printed). Pull requests that touch the partner build run the twin too. What every
   game shows (everything open, nothing to buy, the About line) is checked in a browser by the smoke
   part `partner`; `--drive` does the same in the emulator's WebView over the DevTools protocol, but
   GitHub's emulator went away under it (9 Dec 2026), so CI does not use it. A console error in the
   app's log is a page error, with one exception matched exactly: Capacitor's own "Error injecting
   safe area CSS: TypeError: Cannot read properties of null (reading 'style')", its SystemBars script
   running before the WebView has a page ([ionic-team/capacitor#8530](https://github.com/ionic-team/capacitor/issues/8530);
   our CSS reads only `env(safe-area-inset-*)`), which failed about half the runs (`CAPACITOR_BENIGN` in `tools/partner-log.mjs`).
   The Gradle build tries again (3 tries in all) only when a download fails, such as Maven Central's
   429, and the PR job keeps Gradle's downloads in an Actions cache.
6. **Private output.** This repository is public, and so are its Actions artifacts: nothing of the
   APK is uploaded here. The workflow makes a **draft release** `partner-<prod tag time>` (for
   example `partner-2026-12-09T025137Z`) with `bazibo-partner.apk` and `SHA256SUMS` in the
   **private** repository `MWest2020/bazibo-partner-releases`, with a fine-grained token in the
   secret `PARTNER_RELEASES_TOKEN` (environment `partner`). A release that exists already is
   skipped.
7. **One release per tag, always a draft.** Right before it makes the draft the workflow looks again
   (the build takes minutes), and afterwards it checks that its draft is the only release with that
   tag; if another one appeared meanwhile, the oldest stays and its own draft is deleted again (the
   by-hand script below keeps the oldest too, so a race never leaves none). Nothing here publishes.
8. **Mark is told.** A separate step opens an issue in the private repository, labelled
   `waiting-on-mark`: "Partner-APK <versie> klaar: uitgeven?", with the draft's link and the
   checksum; the daily digest mails it. Default: niet uitgeven. This step is **not fatal**
   (`continue-on-error`): the draft exists by then, and a red run invites a re-run. Until the token
   has Issues read and write (below), GitHub answers 403 and the run shows a warning instead; Mark
   then finds the draft in the releases list.

### The token (one time, by Mark)

GitHub has no API to make a fine-grained token, so Mark makes it once:

1. https://github.com/settings/personal-access-tokens/new
2. Token name `bazibo-partner-releases`, expiration 1 year (or none), resource owner `MWest2020`.
3. Repository access: Only select repositories, `MWest2020/bazibo-partner-releases`.
4. Permissions: Contents Read and write, Issues Read and write (Metadata read comes with them).
5. Generate, copy, then https://github.com/MWest2020/bazibo/settings/environments, environment
   `partner`, Add environment secret: name `PARTNER_RELEASES_TOKEN`, the token as value.

Without the token the `pick` job stops with "No PARTNER_RELEASES_TOKEN" before anything is built (red run,
in the digest). The token exists since 10 Dec 2026 with Contents read and write; Issues read and
write is still missing (the 403 of 11 Dec 2026, run 48886117020), and Mark has been asked to add it
(step 4).

## From the agent host (by hand only)

Mark, 9 Dec 2026, on the first partner APK: "ja, geef een release uit. wat geautomatiseerd kan
worden, automatiseren. beter een fout maken, dan alles in eigen handen". Until the workflow had its
token, the agent host built the partner APK after every promote and published it in the private
repository with the agent's own gh login: `tools/partner-apk-local.sh`, every 15 minutes by the
systemd user timer `bazibo-partner-apk.timer`.

- **The first release**, `partner-20261209T2324Z` (versionCode 493884), is built from main
  `cbc9eee`, not from a production commit: production (`8e7b847`) was from before #294 and had no
  `web/js/partner-build.js`. Its web bundle is what players get, because everything newer than
  production is behind `'test'` flags, which are off in it (`check-no-test-build` passed). Not
  tried on the emulator (the agent host has none) nor on a real partner device. It is published.
- **Since 12 Dec 2026 the timer is disabled** (`systemctl --user disable --now
  bazibo-partner-apk.timer`) and the script does nothing without `--by-hand`. It is the fallback for
  when the workflow cannot run (GitHub down, the token gone):
  `tools/partner-apk-local.sh --by-hand [--dry-run]` from a checkout of main, which
  1. runs one at a time (`flock`), and not while another Gradle build runs on the host;
  2. takes the newest `prod/*` tag; versionCode and versionName from its time, as in the workflow;
  3. deletes a draft of its own whose APK never finished uploading (a run that stopped halfway),
     then does nothing when any release with that tag exists, a draft too, or when the code is not
     above the last release's (`versionCode:` in the release bodies);
  4. builds with `tools/build-partner-apk.sh`, the key in `~/.config/bubbels/` and all its checks
     (`check-no-test-build`, aapt badging, the permission allowlist, dexdump, the certificate);
  5. looks again after the build, makes a **draft** with `bazibo-partner.apk` and `SHA256SUMS`,
     compares the uploaded digest (a wrong one: the draft goes), and deletes its own draft again if an
     older release with the tag appeared meanwhile; it never publishes;
  6. pings Mark (`IDENT=odin CHAN=general`) with the link and the checksum.
- **On the host**: the unit `~/.config/systemd/user/bazibo-partner-apk.{service,timer}` runs
  `~/.local/state/experiments/partner-apk-auto.sh`, which checks out origin/main in
  `~/.worktrees/bazibo-partner-auto-main` and runs `tools/partner-apk-local.sh` from there (without
  `--by-hand`: a no-op, so a timer switched on again by mistake makes nothing); log
  `~/.local/state/partner-apk/run.log`. The partner name for Over Bazibo: `PARTNER_NAME=<name>` in
  `~/.config/bubbels/partner-apk.env`.
- **Not on the emulator.** A by-hand APK is checked but not started on an emulator; say so to Mark.

### 12 Dec 2026: two builders, one tag

After the promote of `bd01924` (`prod/2026-12-12T001400Z`, 00:14 UTC) both builders ran:

- 00:14 the workflow (run 48904252777) looked: no release `partner-2026-12-12T001400Z` yet, so it
  built and started the APK on the emulator.
- 00:15 the host timer looked too: no release yet (the workflow's draft did not exist), so it built,
  made a draft and, as it was written to do since #298, **published it as Latest** at 00:19:43.
- 00:20 the workflow made its draft of the same tag (GitHub lets drafts share a tag name), then its
  own check found the tag twice and failed with "the release is not a draft". Mark's rule that
  partner releases stay drafts until he publishes them was bypassed by the host's publish, not by
  the workflow.
- The promotes of 10 and 11 Dec 2026 did not collide only because the workflow was faster: its
  draft was there when the timer looked, and the timer then did nothing. The run of 11 Dec
  (48886117020) failed later, on the `waiting-on-mark` issue: the token has no Issues write (403
  on the labels API).

Fixed (PR of 12 Dec 2026): the workflow is the one path and makes only drafts (a look again right
before, one release per tag after); its issue step is not fatal; the host timer is disabled and the
script by hand only and draft only. Cleanup: the published release `479014634` (APK
`ef8bc583…`, 0 downloads; Mark is the only collaborator) and its git tag were deleted; the
workflow's draft `479015249` (APK `9f2b1210…`, also started on the emulator) is the one draft of
`partner-2026-12-12T001400Z`.

## Mark's control: who has access to the private repository

The releases are drafts until Mark publishes them, and the repository is private: a published
release reaches nobody until Mark gives someone access. The full version is built in, so give the partner access only once the
contract is signed and paid.

1. A promote runs; within about 20 minutes the partner APK is built, checked, started on the
   emulator and made a **draft** in https://github.com/MWest2020/bazibo-partner-releases/releases,
   with a `waiting-on-mark` issue (once the token has Issues write). Mark publishes it (Edit,
   Publish release) when the partner may have it.
2. The partner gets it:
   - **default: read access to the private repository.** Once: Settings, Collaborators, Add
     people, the partner's GitHub account, role Read. They see the published releases and
     download `bazibo-partner.apk` and `SHA256SUMS`. Taking access away is one click. From then on
     every promote is a new release they can see.
   - **or Mark sends the APK himself**: from the release, through a file share with an expiry date
     (for example Nextcloud with a password and an expiry). No GitHub account needed.
3. Drafts are only Mark's to publish; nothing automatic publishes a partner release.

**Rolling back**: a release that is not right: delete it (Edit, Delete) so it cannot be downloaded
any more; the previous one is still there. A device that installed it keeps it until the next APK (a
higher versionCode always installs over it). A rollback promote of bazibo.nl makes a new release
with the older web bundle and a higher versionCode, so that one can be installed over a broken one.

## For the partner (what to send with the APK)

The details are in [Bazibo for hardware partners](partner-apk-partner.md). In short:

- **Preloading**: install `bazibo-partner.apk` as a normal user app in the factory image or by
  `adb install`; check it first: `sha256sum -c SHA256SUMS`. It works on Android 7.0 (API 24) and
  later without Google Play or Google Play services. It needs Android System WebView **105 or
  newer** (Chromium 105, 2022: Woordzoeker uses container queries and Planeten `:has()`; DJ-set's
  `color-mix` has a fallback). A device without Google Play gets WebView updates only from its maker,
  so ask the partner for the WebView version in their image. (Code entry, which needs WebView 137
  for Ed25519, is not in the partner APK.)
- **Updates**: each new APK is signed with the same key and has a higher versionCode, so it installs
  over the old one in place, and the children's progress stays (it is in the app's own storage).
  The partner installs the new APK on its devices (their update channel or a new factory image).
  There is no update check in the app.
- **Everything is open**: no purchase, no code. The partner may not pass the APK on outside its own
  devices (the contract).
- **Privacy**: no ads, no analytics, no trackers, no accounts, no network requests of its own;
  progress stays on the device. The camera (reading a progress QR code) and the microphone (Papegaai)
  only when a child uses them, after a parent's yes; nothing is stored or sent.
- **No modifications and no extra SDKs**: the APK is used as it is; no re-signing, no repackaging,
  no added libraries, analytics or ads. A changed APK is not Bazibo and loses the in-place updates.
- **Support**: hallo@bazibo.nl.

## Open

- The leak risk: a fully open APK that leaks gives anyone the full Bazibo for free. Mitigations
  are Mark's choice (issue with `waiting-on-mark`): none (the contract covers it), a local check of
  the device brand and model (on the device only, nothing stored or sent), or the partner's name in
  Over Bazibo (built: set the environment variable `PARTNER_NAME` in the environment `partner`, and
  in `~/.config/bubbels/partner-apk.env` on the agent host).
  Default: the name in About plus the contract.
- The WebView version in the partner's image (105 or newer, above): ask for it.
- The licence: the code is MIT, so the contract's "no passing it on" covers our signed partner build
  and the Bazibo name and brand, not the code.
