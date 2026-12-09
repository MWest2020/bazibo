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
