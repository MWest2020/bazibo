// The WebView of the Android app: no usage statistics of its own to Google and no Safe Browsing of the app's own
// pages (docs/reference/android-vitals.md; Play vitals of 28 Dec 2026). Both are manifest settings of Android's
// WebView (developer.android.com, "Manage WebView objects").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const manifest = readFileSync(new URL('../android/app/src/main/AndroidManifest.xml', import.meta.url), 'utf8');
const application = manifest.slice(manifest.indexOf('<application'), manifest.indexOf('</application>'));

test('the WebView opts out of its metrics and of Safe Browsing, inside <application>', () => {
  assert.match(application, /<meta-data android:name="android\.webkit\.WebView\.MetricsOptOut" android:value="true" \/>/);
  assert.match(application, /<meta-data android:name="android\.webkit\.WebView\.EnableSafeBrowsing" android:value="false" \/>/);
});

test('the app still loads only its own pages: no other host allowed to navigate in the WebView', () => {
  const cap = JSON.parse(readFileSync(new URL('../capacitor.config.json', import.meta.url), 'utf8'));
  assert.equal(cap.server?.url, undefined, 'never a remote page in the WebView');
  assert.equal(cap.server?.allowNavigation, undefined, 'links out go through the parental gate to the system browser');
});
