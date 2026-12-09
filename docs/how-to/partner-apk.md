# The partner APK

A hardware partner wants Bazibo preloaded on its devices, which have **no Google Play and no Google
Play services**. Mark's decisions (chat, 9 Dec 2026): an APK, kept private ("ik denk apk prive"),
built automatically, and released only by him ("heb ik dan controle over de uitgifte?"); it must
work without Google Play ("dit moet zonder google playstore he?"); and once the contract is signed
and paid, the partner version has everything: "dan geen unlock: die partner versie heeft alles".

So the partner APK is the Android app with the **full version built in**: every game open from the
first start, no offer, no code entry, no purchase, no Google library of any kind. It reaches the
partner only when Mark publishes it, after the contract and the payment.

The page for the partner itself (what Bazibo is, the privacy promise, preloading, updates, support)
is its own document, [Bazibo for hardware partners](partner-apk-partner.md), in Dutch and English.

**Tested how**: by the checks below and on an Android emulator without Google APIs in CI (AOSP
`default` image, API 34). Not yet on a real device of the partner: ask Mark or the partner to try
the first APK on one of their devices before they preload it.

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
   GitHub's emulator went away under it (9 Dec 2026), so CI does not use it.
6. **Private output.** This repository is public, and so are its Actions artifacts: nothing of the
   APK is uploaded here. The workflow makes a **draft release** `partner-<prod tag time>` (for
   example `partner-2026-12-09T025137Z`) with `bazibo-partner.apk` and `SHA256SUMS` in the
   **private** repository `MWest2020/bazibo-partner-releases`, with a fine-grained token in the
   secret `PARTNER_RELEASES_TOKEN` (environment `partner`). A release that exists already is
   skipped.
7. **Mark is told.** It opens an issue in the private repository, labelled `waiting-on-mark`:
   "Partner-APK <versie> klaar: uitgeven?", with the draft's link and the checksum; the daily
   digest mails it. Default: niet uitgeven.

### The token (one time, by Mark)

GitHub has no API to make a fine-grained token, so Mark makes it once:

1. https://github.com/settings/personal-access-tokens/new
2. Token name `bazibo-partner-releases`, expiration 1 year (or none), resource owner `MWest2020`.
3. Repository access: Only select repositories, `MWest2020/bazibo-partner-releases`.
4. Permissions: Contents Read and write, Issues Read and write (Metadata read comes with them).
5. Generate, copy, then https://github.com/MWest2020/bazibo/settings/environments, environment
   `partner`, Add environment secret: name `PARTNER_RELEASES_TOKEN`, the token as value.

Until then the release job stops with "No PARTNER_RELEASES_TOKEN" before it builds (red run, in the
digest); the agent can build and make the draft from the agent host meanwhile
(`tools/build-partner-apk.sh` with the key in `~/.config/bubbels/`, then `gh release create --draft`
in the private repository).

## Mark's control: nothing reaches the partner until he acts

1. A promote runs; the partner APK is built and checked; a **draft** appears in
   https://github.com/MWest2020/bazibo-partner-releases/releases (only people with write access see
   drafts: Mark).
2. Mark gets the issue (digest mail): "Partner-APK <versie> klaar: uitgeven?". This APK has the
   full version built in: publish it only once the contract is signed and paid.
3. Mark releases it: on the draft, Edit, then **Publish release**. Or he answers `uitgeven` (mail
   or on the issue) and the coding session publishes that one draft for him. Never anyone else,
   never without his word: agents do not publish drafts on their own.
4. The partner gets it:
   - **default: read access to the private repository.** Once: Settings, Collaborators, Add
     people, the partner's GitHub account, role Read. They see published releases (never drafts) and
     download `bazibo-partner.apk` and `SHA256SUMS`. Taking access away is one click.
   - **or a link that expires**: the APK from the release, through a file share with an expiry date
     (for example Nextcloud with a password and an expiry), mailed by Mark. No GitHub account
     needed; the link stops working on the date.
5. Close the issue.

**Rolling back**: a draft that is not right stays a draft, or is deleted (nothing reached anyone).
A published release that is not right: delete it (Edit, Delete) so it cannot be downloaded any more,
and publish the previous one, or wait for the next promote's draft. A device that installed it
keeps it until the next APK (a higher versionCode always installs over it). A rollback promote of
bazibo.nl makes a new draft with the older web bundle and a higher versionCode, so that one can be
installed over a broken one.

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
  Over Bazibo (built: set the environment variable `PARTNER_NAME` in the environment `partner`).
  Default: the name in About plus the contract.
- The WebView version in the partner's image (105 or newer, above): ask for it.
- The licence: the code is MIT, so the contract's "no passing it on" covers our signed partner build
  and the Bazibo name and brand, not the code.
