// Is this a test build? Never in what players get: bazibo.nl and its mirror bazibo-prod.pages.dev
// (promote.yml stages web/ as it is) and the Android and iOS apps (Capacitor's webDir is web/) all ship exactly this file.
//
// Only tools/stage-accept.sh, which only the `accept` and `preview` jobs of ci.yml run, puts
// tools/test-build.on.js in its place in the copy it deploys to bazibo-accept.pages.dev and the PR
// previews: there everything is unlocked for testers, with a badge (Mark, 5 Dec 2026;
// docs/how-to/test-links.md). Nothing a player can set (no address, no setting) turns it on.
// tools/check-no-test-build.mjs (npm test, ci.yml, the fastlane build lane and ios.yml) fails when
// this file is anything but the line below, or when the test build's marker or badge is in a build
// that ships.
export const TEST_BUILD = null;
