// Is this the partner build? Never in what players get from us: bazibo.nl, its mirror and the Google
// Play and iOS apps all ship exactly this file.
//
// Only tools/build-partner-apk.sh, for the partner flavour of the Android app (docs/how-to/partner-apk.md;
// Mark, 9 Dec 2026: a hardware partner preloads Bazibo on devices without Google Play, and "die partner
// versie heeft alles"), puts its own copy in android/app/src/partner/assets/public/js/: there the full
// version is built in, from the first start, with no purchase, no code and no offer. Nothing a player can
// set (no address, no setting, no save) turns it on, and unlock.js honours it only inside the Android app.
// tools/check-no-test-build.mjs (npm test, ci.yml, the fastlane build lane and ios.yml) fails when this
// file is anything but the line below.
export const PARTNER_BUILD = null;
