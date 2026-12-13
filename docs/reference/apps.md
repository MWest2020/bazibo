# Apps

```sh
. ~/.local/opt/android-env.sh       # on the agent host: Node 22, JDK 21, Android SDK
npm ci && npx cap sync              # copy web/ and the plugin into android/ and ios/
cd android && ./gradlew assemblePlayDebug    # app/build/outputs/apk/play/debug/app-play-debug.apk
cd android && ./gradlew bundlePlayRelease    # app/build/outputs/bundle/playRelease/app-play-release.aab, signed if the upload key is set up
```

iOS needs a Mac with Xcode, or the `ios` workflow on a macOS runner ([iOS: build and TestFlight](../how-to/ios.md)). The full release steps
for both stores, including signing, are in `docs/release.md`.

Two Android flavours: `play`, the Google Play app, and `partner`, the APK for a hardware partner's
devices without Google Play, with the full version built in, its own package and key, and no Google
library. The partner APK is built only by `tools/build-partner-apk.sh` (it takes the purchase plugin
out before `cap sync`): [partner APK](../how-to/partner-apk.md).

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

**Apps:** `. ~/.local/opt/android-env.sh`, then `npx cap sync` after every change in `web/`
(the copies inside `android/` and `ios/` are gitignored). Run `cd android && ./gradlew
assemblePlayDebug` for an APK (two flavours: `play`, the Google Play app, `bundlePlayRelease` for Play;
`partner`, the APK for a hardware partner's devices without Google Play with the full version built in,
only through `tools/build-partner-apk.sh` and `.github/workflows/partner-apk.yml`, one per store
release, from the store build's commit with its version name (Mark, 13 Dec 2026: "Partner apk moet altijd
gelijk lopen met de store"): a draft in the private repo MWest2020/bazibo-partner-releases at the store
submission, published when Google Play has published the version; who gets access is Mark's:
[partner APK](../how-to/partner-apk.md)). The Play
build stays byte for byte as it was; `web/js/partner-build.js` is null in everything else we ship
(`tools/check-no-test-build.mjs`). There is no emulator or Mac here; purchases are tested on the Play
internal track or in TestFlight. Never create, print or commit a signing key: the upload key and
its properties file live in `~/.config/bubbels/` (backup in OpenBao; the partner key made on Mark's word
of 9 Dec 2026 beside it, `partner-release.jks`, backup `kv/bubbels/partner-release`), `build.gradle` reads them
from `$BUBBELS_KEYSTORE_PROPERTIES` or that path, and `*.jks` / `keystore.properties` are
gitignored. The Android back button: `web/js/back.js` decides, `main.js` wires it (apps only).
Backup: `android/app/src/main/res/xml/backup_rules.xml` (Android 6-11) and
`data_extraction_rules.xml` (12+, cloud backup and device transfer) must keep including the
`sharedpref` domain, where Capacitor Preferences keeps the save; `tests/native.test.js` checks it.
