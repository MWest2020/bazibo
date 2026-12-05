// The test build (Mark, 5 Dec 2026): the acceptance site and the PR previews come unlocked, and
// production (GitHub Pages, bazibo.nl) and the store apps never do. docs/how-to/test-links.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { TEST_BUILD } from '../web/js/test-build.js';
import { TEST_BUILD as ON } from '../tools/test-build.on.js';
import { testBuildOn, withTestUnlock } from '../web/js/test-unlock.js';
import { createUnlock } from '../web/js/unlock.js';
import { checkDir, needles } from '../tools/check-no-test-build.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

test('web/ (what production and the apps ship) is not a test build', () => {
  assert.equal(TEST_BUILD, null);
  assert.deepEqual(checkDir(join(ROOT, 'web')), []);
});

test('the guard catches the acceptance copy, and that copy is the test build', () => {
  const out = mkdtempSync(join(tmpdir(), 'bazibo-accept-'));
  try {
    execFileSync('sh', [join(ROOT, 'tools/stage-accept.sh'), join(out, 'site')]);
    const site = join(out, 'site');
    assert.equal(readFileSync(join(site, 'js/test-build.js'), 'utf8'), read('tools/test-build.on.js'));
    assert.match(readFileSync(join(site, 'sw.js'), 'utf8'), /const VERSION = 'bubbels-[0-9a-f]{10}-test';/);
    assert.match(readFileSync(join(site, '_headers'), 'utf8'), /X-Robots-Tag: noindex/);
    assert.match(readFileSync(join(site, 'robots.txt'), 'utf8'), /Disallow: \//);
    const problems = checkDir(site).join('\n');
    assert.match(problems, /must be exactly/);
    assert.match(problems, /bazibo-test-build-unlocked/);
    assert.match(problems, /Testversie: alles ontgrendeld/);
    assert.match(problems, /Test build: everything unlocked/);
    assert.match(problems, /cache name/);
    // the other files are the app's own, unchanged
    assert.equal(readFileSync(join(site, 'js/main.js'), 'utf8'), read('web/js/main.js'));
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('the guard looks for the marker and the badge in both languages, never the short toggle words', () => {
  const n = needles();
  assert.ok(n.includes(ON.marker));
  for (const lang of ['nl', 'en']) {
    assert.ok(n.includes(ON.strings[lang]['testBuild.badge']));
    assert.ok(!n.includes(ON.strings[lang]['testBuild.off']));
  }
  assert.equal(ON.unlocked, true);
});

test('only the accept and preview jobs stage the test build; promote ships web/ as it is', () => {
  const ci = read('.github/workflows/ci.yml');
  const jobs = ci.slice(ci.indexOf('\njobs:\n')).split(/\n  (?=[a-z]+:\n)/).slice(1);
  const staging = jobs.filter((j) => j.includes('tools/stage-accept.sh')).map((j) => j.split(':')[0].trim());
  assert.deepEqual(staging.sort(), ['accept', 'preview']);
  assert.match(ci, /node tools\/check-no-test-build\.mjs web/);
  const promote = read('.github/workflows/promote.yml');
  assert.doesNotMatch(promote, /stage-accept|test-build/);
  assert.match(promote, /upload-pages-artifact@v3\n\s+with:\n\s+path: web\n/);
  for (const wf of ['ios.yml', 'social-media.yml']) assert.doesNotMatch(read(`.github/workflows/${wf}`), /stage-accept|test-build\.on/);
});

test('the store apps are built from web/ and checked after every cap sync', () => {
  assert.equal(JSON.parse(read('capacitor.config.json')).webDir, 'web');
  const ios = read('.github/workflows/ios.yml');
  assert.match(ios, /npx cap sync ios\n\s+- name: no test build in the app\n\s+run: node tools\/check-no-test-build\.mjs ios\/App\/App\/public\n/);
  const fastfile = read('fastlane/Fastfile');
  const syncs = [...fastfile.matchAll(/npx cap sync (android|ios)/g)];
  assert.ok(syncs.length >= 1);
  for (const m of syncs) {
    const after = fastfile.slice(m.index, m.index + 400);
    const dir = m[1] === 'android' ? 'android/app/src/main/assets/public' : 'ios/App/App/public';
    assert.ok(after.includes(`no_test_build!("${dir}")`), `fastlane: cap sync ${m[1]} without the guard right after it`);
  }
});

test('the test build opens only on the acceptance host, on the web, with the flag', () => {
  const on = { unlocked: true };
  for (const host of ['bazibo-accept.pages.dev', 'test-build-unlocked.bazibo-accept.pages.dev', 'a1b2c3d4.bazibo-accept.pages.dev', '127.0.0.1']) {
    assert.equal(testBuildOn(on, { host }), true, host);
  }
  for (const host of ['bazibo.nl', 'www.bazibo.nl', 'mwest2020.github.io', 'localhost', 'bazibo-accept.pages.dev.evil.nl', 'xbazibo-accept.pages.dev', 'a.b.bazibo-accept.pages.dev', '']) {
    assert.equal(testBuildOn(on, { host }), false, host);
  }
  assert.equal(testBuildOn(on, { host: 'bazibo-accept.pages.dev', native: true }), false);
  assert.equal(testBuildOn(null, { host: 'bazibo-accept.pages.dev' }), false);
  assert.equal(testBuildOn({ unlocked: 'yes' }, { host: 'bazibo-accept.pages.dev' }), false);
  assert.equal(testBuildOn(TEST_BUILD, { host: 'bazibo-accept.pages.dev' }), false);
});

function fakeBilling() {
  let fn = () => {};
  return {
    available: true,
    kind: 'code',
    start: async () => ({ ok: true, owned: false }),
    buy: async () => ({ ok: false, reason: 'cancelled' }),
    restore: async () => ({ ok: true, owned: false }),
    redeem: async () => ({ ok: true, owned: true }),
    price: () => '',
    onOwnedChange: (f) => (fn = f),
    fire: (o) => fn(o),
  };
}

test('the test unlock opens everything, a tester can lock it, and the real purchase still works', async () => {
  const saved = [];
  const real = createUnlock({ billing: fakeBilling(), cache: { get: () => false, set: (v) => saved.push(v) } });
  const u = withTestUnlock(real);
  const seen = [];
  u.onChange((o) => seen.push(o));
  assert.equal(u.owned, true);
  assert.equal(u.testBuild, true);
  assert.equal(u.kind, 'code');
  assert.equal(u.available, true);
  u.setTestUnlocked(false);
  assert.equal(u.owned, false);
  assert.equal(u.testUnlocked, false);
  assert.deepEqual(seen, [false]);
  u.setTestUnlocked(false); // no change, no event
  assert.deepEqual(seen, [false]);
  // with the unlock off, the code flow runs for real and opens it
  const r = await u.redeem('BZB1.x');
  assert.equal(r.ok, true);
  assert.equal(u.owned, true);
  assert.deepEqual(seen, [false, true]);
  // the real state was saved by the real unlock, the test toggle saved nothing
  assert.ok(saved.every((v) => v === true));
  u.setTestUnlocked(true);
  assert.deepEqual(seen, [false, true]); // already open: nothing changes for the games
});

test('the test unlock never writes the real cache, and a real change under it is not seen while it is on', () => {
  const b = fakeBilling();
  const saved = [];
  const real = createUnlock({ billing: b, cache: { get: () => false, set: (v) => saved.push(v) } });
  const u = withTestUnlock(real);
  const seen = [];
  u.onChange((o) => seen.push(o));
  assert.deepEqual(saved, []);
  b.fire(false);
  assert.deepEqual(seen, []);
  u.setTestUnlocked(false);
  b.fire(true);
  assert.deepEqual(seen, [false, true]);
  assert.equal(real.owned, true);
});

test('preview-cleanup deletes only previews, never the acceptance site or the Instagram hosts', () => {
  const wf = read('.github/workflows/preview-cleanup.yml');
  assert.match(wf, /types: \[closed\]/);
  assert.match(wf, /\?env=preview&/);
  assert.match(wf, /case "\$1" in ''\|main\|accept\|production\|ig-\*\) return 0;;/);
  assert.match(wf, /case "\$alias" in ig-\*\) return 0;;/);
  assert.match(wf, /head\.repo\.full_name == github\.repository/);
});
