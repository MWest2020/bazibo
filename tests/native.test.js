import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RELEASE } from '../web/js/release.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('Android keeps save data in the phone backup and in a phone-to-phone transfer', () => {
  // Capacitor Preferences lives in shared_prefs/CapacitorStorage.xml: it must be in the Auto Backup
  // of Android 6-11 (fullBackupContent) and, on Android 12+, in both the cloud backup and the
  // device transfer (dataExtractionRules)
  const manifest = read('android/app/src/main/AndroidManifest.xml');
  assert.match(manifest, /android:allowBackup="true"/);
  assert.match(manifest, /android:fullBackupContent="@xml\/backup_rules"/);
  assert.match(manifest, /android:dataExtractionRules="@xml\/data_extraction_rules"/);
  const sharedPref = /<include\s+domain="sharedpref"\s+path="\."\s*\/>/;
  const full = read('android/app/src/main/res/xml/backup_rules.xml');
  assert.match(full, /<full-backup-content>[\s\S]*<\/full-backup-content>/);
  assert.match(full, sharedPref);
  const rules = read('android/app/src/main/res/xml/data_extraction_rules.xml');
  for (const section of ['cloud-backup', 'device-transfer']) {
    const body = rules.match(new RegExp(`<${section}[^>]*>([\\s\\S]*?)</${section}>`));
    assert.ok(body, `${section} is missing`);
    assert.match(body[1], sharedPref, `${section} leaves out shared_prefs`);
    assert.doesNotMatch(body[1], /<exclude\s+domain="sharedpref"/, `${section} excludes shared_prefs`);
  }
  assert.doesNotMatch(full, /<exclude\s+domain="sharedpref"/);
});

test('both apps ship the Preferences plugin the save data uses', () => {
  assert.ok(JSON.parse(read('package.json')).dependencies['@capacitor/preferences']);
  assert.match(read('android/capacitor.settings.gradle'), /:capacitor-preferences/);
  assert.match(read('ios/App/CapApp-SPM/Package.swift'), /CapacitorPreferences/);
});

// Voortgang overzetten: the camera, declared honestly and not required
test('the camera permission for scanning a progress code is declared, optional, and explained on iOS', async () => {
  const { readFileSync } = await import('node:fs');
  const manifest = readFileSync(new URL('../android/app/src/main/AndroidManifest.xml', import.meta.url), 'utf8');
  assert.match(manifest, /android\.permission\.CAMERA/);
  assert.match(manifest, /android\.hardware\.camera" android:required="false"/);
  assert.match(manifest, /android\.hardware\.camera\.autofocus" android:required="false"/);
  const plist = readFileSync(new URL('../ios/App/App/Info.plist', import.meta.url), 'utf8');
  assert.match(plist, /<key>NSCameraUsageDescription<\/key>\s*<string>[^<]*QR[^<]*<\/string>/);
});

// Papegaai: the microphone, declared honestly, not required, explained to parents on iOS
test('the microphone for Papegaai is declared for the WebView, optional, and explained on iOS', () => {
  const manifest = read('android/app/src/main/AndroidManifest.xml');
  assert.match(manifest, /<uses-permission android:name="android\.permission\.RECORD_AUDIO" \/>/);
  // Capacitor's BridgeWebChromeClient asks RECORD_AUDIO and MODIFY_AUDIO_SETTINGS for a page's
  // AUDIO_CAPTURE and denies the page unless both are granted: without the second, never a microphone
  assert.match(manifest, /<uses-permission android:name="android\.permission\.MODIFY_AUDIO_SETTINGS" \/>/);
  // RECORD_AUDIO alone would make Play require a microphone and hide the app from devices without one
  assert.match(manifest, /android\.hardware\.microphone" android:required="false"/);
  const plist = read('ios/App/App/Info.plist');
  const text = plist.match(/<key>NSMicrophoneUsageDescription<\/key>\s*<string>([^<]*)<\/string>/);
  assert.ok(text, 'NSMicrophoneUsageDescription is missing');
  assert.match(text[1], /Papegaai/);
  assert.match(text[1], /niet bewaard of verstuurd/); // Dutch, for the parent who sees the system question
  assert.match(text[1], /never stored or sent/);
});

// The App Store: export compliance, no tracking, and a privacy manifest that is in the build
test('iOS declares no encryption, no tracking, and ships its privacy manifest', () => {
  const plist = read('ios/App/App/Info.plist');
  assert.match(plist, /<key>ITSAppUsesNonExemptEncryption<\/key>\s*<false\/>/);
  assert.doesNotMatch(plist, /NSUserTrackingUsageDescription|SKAdNetworkItems|NSAdvertisingAttributionReportEndpoint/);
  assert.doesNotMatch(plist, /armv7/, 'the app is 64-bit only (iOS 15+)');
  const manifest = read('ios/App/App/PrivacyInfo.xcprivacy');
  assert.match(manifest, /<key>NSPrivacyTracking<\/key>\s*<false\/>/);
  assert.match(manifest, /<key>NSPrivacyTrackingDomains<\/key>\s*<array\/>/);
  // Nothing collected, unless the iOS app counts a code (#163 with #174): then the code (Purchase
  // History) and the random install id (Device ID), for App Functionality, never tracking. A kill
  // (a flag false) may leave the declaration in place: over-declaring is allowed, under-declaring not.
  if (RELEASE['app-code-ios'] === true && RELEASE['app-code-tellen'] === true) {
    for (const type of ['DeviceID', 'PurchaseHistory']) {
      const entry = manifest.match(new RegExp(`<dict>\\s*<key>NSPrivacyCollectedDataType<\\/key>\\s*<string>NSPrivacyCollectedDataType${type}<\\/string>[\\s\\S]*?<\\/dict>`));
      assert.ok(entry, `PrivacyInfo.xcprivacy declares ${type} once the iOS app counts a code`);
      assert.match(entry[0], /<key>NSPrivacyCollectedDataTypeTracking<\/key>\s*<false\/>/);
      assert.match(entry[0], /<key>NSPrivacyCollectedDataTypeLinked<\/key>\s*<true\/>/, 'linked, as store/forms.md answers in App Privacy');
      assert.match(entry[0], /<key>NSPrivacyCollectedDataTypePurposes<\/key>\s*<array>\s*<string>NSPrivacyCollectedDataTypePurposeAppFunctionality<\/string>\s*<\/array>/);
    }
  } else if (!/NSPrivacyCollectedDataTypeDeviceID/.test(manifest)) {
    assert.match(manifest, /<key>NSPrivacyCollectedDataTypes<\/key>\s*<array\/>/);
  }
  assert.match(manifest, /NSPrivacyAccessedAPICategoryUserDefaults<\/string>\s*<key>NSPrivacyAccessedAPITypeReasons<\/key>\s*<array>\s*<string>CA92\.1<\/string>/);
  // in the App target's resources, or it never reaches the build
  const pbx = read('ios/App/App.xcodeproj/project.pbxproj');
  assert.match(pbx, /\/\* PrivacyInfo\.xcprivacy in Resources \*\/ = \{isa = PBXBuildFile;/);
  const resources = pbx.match(/\/\* Resources \*\/ = \{\s*isa = PBXResourcesBuildPhase;[\s\S]*?\};/);
  assert.match(resources[0], /PrivacyInfo\.xcprivacy in Resources/);
});

// The release build signs with the App Store profile from the iOS workflow (docs/how-to/ios.md)
test('the iOS release build signs manually with the App Store profile; the workflow runs only by hand', () => {
  const pbx = read('ios/App/App.xcodeproj/project.pbxproj');
  const release = pbx.match(/504EC3181FED79650016851F \/\* Release \*\/ = \{[\s\S]*?name = Release;/)[0];
  assert.match(release, /CODE_SIGN_STYLE = Manual;/);
  assert.match(release, /CODE_SIGN_IDENTITY = "Apple Distribution";/);
  assert.match(release, /PROVISIONING_PROFILE_SPECIFIER = "Bazibo App Store";/);
  assert.match(release, /PRODUCT_BUNDLE_IDENTIFIER = work\.westerweel\.bazibo;/);
  const wf = read('.github/workflows/ios.yml');
  const on = wf.match(/^on:\n([\s\S]*?)^\S/m)[1];
  assert.match(on, /workflow_dispatch/);
  assert.doesNotMatch(on, /push|pull_request|schedule/, 'macOS minutes: never on a push or a PR');
  assert.match(wf, /^    environment: ios$/m, 'the signing secrets live in the environment ios (main only)');
  // the upload lane only uploads: never to App Review, never to external testers
  const fastfile = read('fastlane/Fastfile');
  const lane = fastfile.match(/lane :upload do[\s\S]*?\n  end\n/)[0];
  assert.match(lane, /skip_submission: true/);
  assert.match(lane, /distribute_external: false/);
  assert.doesNotMatch(lane, /submit_for_review|submit_beta_review|deliver|distribute_external: true|groups:/);
  assert.doesNotMatch(wf, /submit_for_review|deliver\b/);
});

// The App Store lists the languages the binary declares (Mark's mail of 17 Dec 2026: the iOS version "met dezelfde vijf
// taalversies"): the app's five, as the store listings (tools/store-to-fastlane.mjs LOCALES).
test('iOS Info.plist declares the app\'s five languages', async () => {
  const { LOCALES } = await import('../tools/store-to-fastlane.mjs');
  const plist = readFileSync(new URL('../ios/App/App/Info.plist', import.meta.url), 'utf8');
  const block = plist.match(/<key>CFBundleLocalizations<\/key>\s*<array>([\s\S]*?)<\/array>/);
  assert.ok(block, 'CFBundleLocalizations');
  assert.deepEqual([...block[1].matchAll(/<string>([^<]+)<\/string>/g)].map((m) => m[1]), [...new Set(Object.keys(LOCALES).map((l) => l.split('-')[0]))]); // en and en-us are one app language
});
