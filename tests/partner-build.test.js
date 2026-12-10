// The partner build (docs/how-to/partner-apk.md; Mark, 9 Dec 2026: a hardware partner preloads Bazibo on
// devices without Google Play, and "die partner versie heeft alles"): the full version built in, only in
// the partner flavour of the Android app, never on the web or in the Play or iOS app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PARTNER_BUILD } from '../web/js/partner-build.js';
import { partnerFullOn, partnerName, fullBuiltIn, createUnlock, noBilling } from '../web/js/unlock.js';
import { hideSales } from '../web/js/store-links.js';
import { checkDir, flagFileOk, PARTNER_NULL } from '../tools/check-no-test-build.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const app = (platform = 'android', native = true) => ({ Capacitor: { isNativePlatform: () => native, getPlatform: () => platform } });
const ON = { full: true, name: 'Testpartner' };

test('web/ ships the partner flag off: the website, the Play app and the iOS app all carry this file', () => {
  assert.equal(PARTNER_BUILD, null);
  assert.ok(flagFileOk(read('web/js/partner-build.js'), PARTNER_NULL));
  assert.match(read('web/sw.js'), /'js\/partner-build\.js',/);
});

test('the flag opens everything only inside the Android app, never on the web or in the iOS app', () => {
  assert.equal(partnerFullOn(null, app()), false);
  assert.equal(partnerFullOn(ON, undefined), false);
  assert.equal(partnerFullOn(ON, {}), false, 'the website');
  assert.equal(partnerFullOn(ON, app('ios')), false);
  assert.equal(partnerFullOn(ON, app('android', false)), false);
  assert.equal(partnerFullOn({ full: 'true' }, app()), false, 'only the boolean true');
  assert.equal(partnerFullOn({ name: 'x' }, app()), false);
  assert.equal(partnerFullOn(ON, app()), true);
});

test("the partner's name for Over Bazibo: only in the partner build, only plain characters", () => {
  assert.equal(partnerName(ON, app()), 'Testpartner');
  assert.equal(partnerName(ON, {}), '');
  assert.equal(partnerName({ full: true, name: '  Acme & Co.  ' }, app()), 'Acme & Co.');
  assert.equal(partnerName({ full: true, name: '<img src=x>' }, app()), '');
  assert.equal(partnerName({ full: true, name: 'x'.repeat(41) }, app()), '');
  assert.equal(partnerName({ full: true }, app()), '');
});

test('the built-in full version: open from the first moment, nothing cached, nothing asked of a store', async () => {
  const writes = [];
  const unlock = createUnlock({ billing: fullBuiltIn, cache: { get: () => false, set: (v) => writes.push(v) } });
  assert.equal(unlock.owned, true);
  assert.equal(unlock.builtIn, true);
  assert.equal(unlock.codeEntry, false);
  assert.equal(unlock.kind, 'store');
  assert.deepEqual(await unlock.start(), { ok: true, owned: true });
  assert.equal(unlock.owned, true);
  assert.equal(unlock.price(), '');
  assert.equal(createUnlock({ billing: noBilling }).builtIn, false);
  // main.js picks it before anything else, and only from the partner flag
  const main = read('web/js/main.js');
  assert.match(main, /^const PARTNER_FULL = partnerFullOn\(\);$/m);
  assert.match(main, /const billing = PARTNER_FULL\s*\?\s*fullBuiltIn\s*:/);
  assert.equal(main.match(/fullBuiltIn/g).length, 2, 'imported once, used once');
  assert.match(main, /\|\| unlock\.builtIn; \/\/ the partner build: nothing to buy/);
});

test("the parents' pages say nothing about buying in the partner build", () => {
  const doc = { querySelectorAll: () => [{ hidden: false }, { hidden: false }] };
  const win = { ...app(), location: { protocol: 'https:', hostname: 'localhost' } };
  assert.equal(hideSales(doc, win, true, ON), 2);
  assert.equal(hideSales(doc, win, true, null), 0, 'the Play app keeps them');
  assert.equal(hideSales(doc, { location: { protocol: 'https:', hostname: 'bazibo.nl' } }, true, ON), 0, 'the website keeps them');
});

test('the guard catches a partner copy in a build that ships', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bz-partner-'));
  try {
    mkdirSync(join(dir, 'js'));
    writeFileSync(join(dir, 'index.html'), '<!doctype html>');
    writeFileSync(join(dir, 'js', 'test-build.js'), 'export const TEST_BUILD = null;\n');
    writeFileSync(join(dir, 'js', 'partner-build.js'), PARTNER_NULL + '\n');
    assert.deepEqual(checkDir(dir), []);
    writeFileSync(join(dir, 'js', 'partner-build.js'), 'export const PARTNER_BUILD = { full: true, name: "" };\n');
    assert.equal(checkDir(dir).length, 1);
    assert.match(checkDir(dir)[0], /partner-build\.js: must be exactly/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the Play flavour is the app as before; the partner flavour has its own package, key and no Google Play', () => {
  const gradle = read('android/app/build.gradle');
  assert.match(gradle, /applicationId "work\.westerweel\.bazibo"\n/);
  const flavours = gradle.match(/productFlavors \{([\s\S]*?)\n {4}\}/)[1];
  assert.match(flavours, /play \{\s*dimension 'dist'\s*if \(uploadKey\) signingConfig signingConfigs\.upload\s*\}/, 'play: nothing but its key');
  assert.match(flavours, /partner \{\s*dimension 'dist'\s*applicationId 'work\.westerweel\.bazibo\.partner'\s*if \(partnerKey\) signingConfig signingConfigs\.partner\s*\}/);
  assert.match(gradle, /loadKey\('BAZIBO_PARTNER_KEYSTORE_PROPERTIES', 'partner-keystore\.properties'\)/);
  for (const group of ['com.android.billingclient', 'com.google.android.gms', 'com.google.firebase']) {
    assert.match(gradle, new RegExp(`configurations\\.matching \\{ it\\.name\\.startsWith\\('partner'\\) \\}[\\s\\S]*exclude group: '${group.replace(/\./g, '\\.')}'`));
  }
  assert.match(read('android/app/src/partner/AndroidManifest.xml'), /<uses-permission android:name="com\.android\.vending\.BILLING" tools:node="remove" \/>/);
  // fastlane builds the play flavour only
  assert.match(read('fastlane/Fastfile'), /gradle\(project_dir: File\.join\(ROOT, "android"\), task: "bundle", flavor: "Play", build_type: "Release"/);
  // the partner's partner-build.js is written at build time, into the partner flavour only, never committed
  assert.match(read('android/.gitignore'), /^app\/src\/partner\/assets\/$/m);
  const tracked = execFileSync('git', ['ls-files', 'android', 'web'], { cwd: ROOT, encoding: 'utf8' }).split('\n');
  assert.deepEqual(tracked.filter((f) => /partner-build\.js$/.test(f)), ['web/js/partner-build.js']);
  const script = read('tools/build-partner-apk.sh');
  assert.match(script, /"\$SRC\/android\/app\/src\/partner\/assets\/public\/js\/partner-build\.js"/);
  assert.match(script, /npm uninstall [^\n]*cordova-plugin-purchase/);
  assert.equal(script.match(/full: true/g).length, 1);
});

test("the emulator check excepts exactly one console line of Capacitor's own (tools/partner-log.mjs)", async () => {
  const { CAPACITOR_BENIGN, isConsoleError, isBenignConsole } = await import('../tools/partner-log.mjs');
  // one entry, Capacitor's SystemBars race (ionic-team/capacitor#8530); a new one needs its own reason
  assert.equal(CAPACITOR_BENIGN.size, 1);
  const known = "File:  - Line 6 - Msg: Error injecting safe area CSS: TypeError: Cannot read properties of null (reading 'style')";
  assert.ok(isBenignConsole(`E/Capacitor/Console( 2138): ${known}`));
  assert.ok(isBenignConsole(`E/Capacitor/Console(12345): ${known}\r`));
  // anything else is still a page error: other errors, the same words with more, our own files
  for (const l of [
    `E/Capacitor/Console( 2138): ${known} and more`,
    `E/Capacitor/Console( 2138): File: https://localhost/js/main.js - Line 6 - Msg: Error injecting safe area CSS: TypeError: Cannot read properties of null (reading 'style')`,
    "E/Capacitor/Console( 2138): File: https://localhost/js/main.js - Line 12 - Msg: TypeError: Cannot read properties of null (reading 'style')",
    'E/Capacitor/Console( 2138): File:  - Line 6 - Msg: Error injecting safe area CSS: ReferenceError: x is not defined',
    'E/Capacitor/Console: Uncaught Error',
  ]) {
    assert.ok(isConsoleError(l), l);
    assert.ok(!isBenignConsole(l), l);
  }
  // only an error line is ever excepted, and the emulator check uses these two
  assert.ok(!isBenignConsole(`I/Capacitor/Console( 2138): ${known}`));
  const tool = read('tools/partner-emulator.mjs');
  assert.match(tool, /if \(isConsoleError\(l\)\) \{\n\s+if \(isBenignConsole\(l\)\) benign\+\+;\n\s+else problems\.push\(`page error:/);
});
