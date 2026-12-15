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

test('the screen check reads uiautomator dumps: text, content-desc, bounds; only nodes on the screen', async () => {
  const { parseUi, findNode, centre, UI } = await import('../tools/partner-log.mjs');
  const xml = `<?xml version='1.0' encoding='UTF-8' standalone='yes' ?><hierarchy rotation="0">
    <node index="0" text="" content-desc="Settings" class="android.widget.Button" bounds="[960,80][1060,180]" />
    <node index="1" text="Dots and Boxes" content-desc="" bounds="[40,1900][500,2100]"><node index="0" text="hidden" bounds="[0,0][0,0]" /></node>
    <node index="2" text="Partner edition for Acme &amp; Co.: every game is open." content-desc="" bounds="[40,600][1040,700]" />
  </hierarchy>`;
  const nodes = parseUi(xml);
  assert.equal(nodes.length, 4);
  assert.deepEqual(centre(findNode(nodes, UI.settings)), [1010, 130]);
  assert.equal(findNode(nodes, /Kamertje|Dots and Boxes|Käsekästchen/).text, 'Dots and Boxes');
  assert.equal(findNode(nodes, /hidden/), null, 'a node without an area is not on the screen');
  assert.equal(findNode(nodes, UI.partnerLine).text, 'Partner edition for Acme & Co.: every game is open.');
  // in sight only (the WebView also lists nodes scrolled off the screen), and a button before a heading
  const view = { W: 1080, H: 2400 };
  const more = parseUi(`<node text="" content-desc="Settings" clickable="true" bounds="[960,-900][1060,-800]" />
    <node text="Over Bazibo" clickable="false" bounds="[40,500][1040,560]" />
    <node text="Over Bazibo" clickable="true" bounds="[40,900][1040,1000]" />
    <node text="Dots and Boxes" bounds="[40,2500][500,2700]" />`);
  assert.equal(findNode(more, UI.settings), more[0]);
  assert.equal(findNode(more, UI.settings, view), null, 'scrolled off the top');
  assert.equal(findNode(more, /Dots and Boxes/, view), null, 'below the screen');
  assert.equal(findNode(more, UI.about, view), more[2], 'the clickable one');
  // Over Bazibo: the tile (name, or name and its line) or the older button, in the three languages
  for (const t of ['Over Bazibo', 'About Bazibo Who makes it', 'Über Bazibo', 'Lees het verhaal', 'Read the story']) assert.ok(UI.about.test(t), t);
  assert.ok(!UI.about.test('Over Bazibo-code'), 'a word boundary after the name');
  // what a partner never sees in Settings, and what it may
  for (const t of ['Volledige versie', 'Full version Free part', 'Vollversion', 'Gratis deel', 'More about the full version']) assert.ok(UI.forSale.test(t), t);
  for (const t of ['Partnerversie: alle spellen zijn open.', 'Taal', 'Over Bazibo', 'Privacy']) assert.ok(!UI.forSale.test(t), t);
  // the emulator check uses them: --ui on the twin and on the signed APK
  const tool = read('tools/partner-emulator.mjs');
  assert.match(tool, /if \(SCREEN\) await screenCheck\(\)/);
  const wf = read('.github/workflows/partner-apk.yml');
  assert.equal(wf.match(/node tools\/partner-emulator\.mjs [^\n]*--ui --expect "\$EXPECT"/g).length, 2);
});

// The partner APK follows the store (Mark, 13 Dec 2026: "Partner apk moet altijd gelijk lopen met de store").
test('the partner APK is built per store release, never after a promote, and published only with publish', () => {
  const wf = read('.github/workflows/partner-apk.yml');
  assert.doesNotMatch(wf, /workflow_run|workflows: \[promote\]/, 'no partner build from production between store releases');
  assert.doesNotMatch(wf, /origin\/production/);
  const on = wf.match(/\non:\n([\s\S]*?)\npermissions:/)[1];
  assert.deepEqual([...on.matchAll(/^ {2}(\w+):/gm)].map((m) => m[1]), ['workflow_dispatch', 'pull_request']);
  assert.match(on, /version:\n\s+description: [^\n]*store\/<version>[^\n]*\n\s+required: true/);
  assert.match(on, /publish:\n[^\n]*\n\s+type: boolean\n\s+required: false\n\s+default: false/);
  assert.match(wf, /tools\/partner-store-version\.sh "\$VERSION" "\$INPUT_RELEASE" "\$INPUT_PUBLISH"/);
  // the release job makes a draft only; the publish job publishes, only when publish is on, as Latest
  const release = wf.slice(wf.indexOf('\n  release:\n'), wf.indexOf('\n  publish:\n'));
  const publish = wf.slice(wf.indexOf('\n  publish:\n'));
  assert.match(release, /gh release create "\$TAG" [^\n]*--draft/);
  assert.doesNotMatch(release, /draft=false|make_latest/);
  assert.match(publish, /needs\.pick\.outputs\.publish == 'true'/);
  assert.match(publish, /-F draft=false -f make_latest=true/);
  assert.match(publish, /cmp -s "\$RUNNER_TEMP\/got\.txt" "\$RUNNER_TEMP\/want\.txt" \|\| \[ "\$sums" != "sha256:\$want" \]/, 'the published APKs are the ones built and checked');
  // no question to Mark any more: he decided
  assert.doesNotMatch(wf, /waiting-on-mark/);
  // the by-hand host builder from production is gone
  assert.throws(() => read('tools/partner-apk-local.sh'));
});

test('tools/partner-store-version.sh: the commit and the codes of a store release, or a clear refusal', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bz-store-'));
  const git = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', '-c', 'tag.gpgSign=false', '-c', 'commit.gpgSign=false', ...a], { cwd: dir, encoding: 'utf8' });
  const run = (...a) => {
    try {
      return { ok: true, out: execFileSync(join(ROOT, 'tools/partner-store-version.sh'), a, { cwd: dir, encoding: 'utf8', stdio: 'pipe', env: { ...process.env, GITHUB_STEP_SUMMARY: '' } }) };
    } catch (e) {
      return { ok: false, out: String(e.stderr) };
    }
  };
  try {
    git('init', '-q', '-b', 'main');
    mkdirSync(join(dir, 'store'));
    writeFileSync(join(dir, 'store', 'release-notes.md'), '# Release notes\n\n## 1.19.0 (version code 22, 13 Dec 2026; iOS 1.19.0)\n\n## 1.18.0 (version code 21, 9 Dec 2026)\n');
    git('add', '.');
    git('commit', '-q', '-m', 'store build');
    const sha = git('rev-parse', 'HEAD').trim();
    git('tag', 'prod/2026-12-12T192151Z');
    git('tag', '-a', 'store/1.19.0', '-m', 'Bazibo 1.19.0 to the stores\n\nversionCode: 22');
    const ok = run('1.19.0', 'true', 'true');
    assert.ok(ok.ok, ok.out);
    assert.equal(ok.out, `sha=${sha}\ntag=partner-1.19.0\nrelease=true\npublish=true\ncode=1000022\nname=1.19.0\nstore_code=22\n`);
    assert.match(run('1.19.0').out, /^publish=false$/m);
    // refusals
    assert.match(run('1.19').out, /x\.y\.z/);
    assert.match(run('1.19.0', 'false', 'true').out, /publish needs release/);
    assert.match(run('1.20.0').out, /no annotated tag store\/1\.20\.0/);
    git('tag', 'store/1.18.0');
    assert.match(run('1.18.0').out, /no annotated tag store\/1\.18\.0/, 'a lightweight tag has no version code');
    git('tag', '-d', 'store/1.18.0');
    git('tag', '-a', 'store/1.18.0', '-m', 'versionCode: 23');
    assert.match(run('1.18.0').out, /the tag and the release record disagree/);
    git('tag', '-d', 'store/1.18.0');
    git('tag', '-a', 'store/1.18.0', '-m', 'no code here');
    assert.match(run('1.18.0').out, /has no line 'versionCode: <n>'/);
    git('tag', '-d', 'prod/2026-12-12T192151Z');
    assert.match(run('1.19.0').out, /never on production/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
