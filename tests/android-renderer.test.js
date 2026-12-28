// The Android app's safety net when the WebView's renderer process is gone (docs/reference/android-vitals.md):
// MainActivity starts the page anew instead of letting the WebView end the app, at most 3 times in 10 minutes
// (RendererRecovery; its own JUnit test is android/app/src/test/.../RendererRecoveryTest.java), and only while the
// resource flag bazibo_renderer_recover is true.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const JAVA = 'android/app/src/main/java/work/westerweel/bazibo/';

test('MainActivity handles a renderer that is gone, behind its flag and RendererRecovery', () => {
  const main = read(`${JAVA}MainActivity.java`);
  assert.match(main, /getResources\(\)\.getBoolean\(R\.bool\.bazibo_renderer_recover\)/);
  assert.match(main, /getBridge\(\)\.addWebViewListener\(new RendererGone\(\)\)/);
  assert.match(main, /private static final RendererRecovery RECOVERY = new RendererRecovery\(3, 10 \* 60_000L\);/, 'static: survives recreate()');
  assert.match(main, /public boolean onRenderProcessGone\(WebView view, RenderProcessGoneDetail detail\)/);
  assert.match(main, /!RECOVERY\.allow\(SystemClock\.elapsedRealtime\(\)\)\) \{[^}]*return false;/, 'past the limit: crash as before');
  assert.match(main, /removeView\(view\);\s*recreate\(\);\s*return true;/, 'the dead WebView off the screen, a fresh activity');
  assert.doesNotMatch(main, /\.reload\(\)|loadUrl\(/, 'never a reload of the dead WebView');
  assert.match(main, /if \(!seen && !isFinishing\(\) && !isDestroyed\(\)\) \{[^}]*recreateOnStart = true;\s*return true;/, 'in the background: the fresh start waits');
  assert.match(main, /public void onStart\(\) \{\s*super\.onStart\(\);\s*if \(recreateOnStart\) \{\s*recreateOnStart = false;\s*recreate\(\);/);
});

test('the flag is a resource, on, and nothing else in the app reads it', () => {
  assert.match(read('android/app/src/main/res/values/bools.xml'), /<bool name="bazibo_renderer_recover">true<\/bool>/);
  const rec = read(`${JAVA}RendererRecovery.java`);
  assert.match(rec, /synchronized boolean allow\(long nowMs\)/);
  assert.doesNotMatch(rec, /import android\./, 'pure Java: the JUnit test runs it without a device');
});
