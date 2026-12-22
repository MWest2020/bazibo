// The test build (Mark, 5 Dec 2026): the acceptance site and the PR previews come unlocked, and
// production (bazibo.nl, bazibo-prod.pages.dev) and the store apps never do. docs/how-to/test-links.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, readdirSync, cpSync, symlinkSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { TEST_BUILD } from '../web/js/test-build.js';
import { TEST_BUILD as ON } from '../tools/test-build.on.js';
import { testBuildOn, withTestUnlock } from '../web/js/test-unlock.js';
import { createUnlock } from '../web/js/unlock.js';
import { checkDir, checkFlags, needles, flagFileOk } from '../tools/check-no-test-build.mjs';
import { assets, currentHashes, expectedHashes } from '../tools/sw-version.mjs';
import { RELEASE } from '../web/js/release.js';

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
    assert.match(readFileSync(join(site, 'sw.js'), 'utf8'), /const VERSION = 'bubbels-[0-9a-f]{10}-\d+-test';/);
    assert.match(readFileSync(join(site, '_headers'), 'utf8'), /X-Robots-Tag: noindex/);
    assert.match(readFileSync(join(site, 'robots.txt'), 'utf8'), /Disallow: \//);
    const problems = checkDir(site).join('\n');
    assert.match(problems, /must be exactly/);
    assert.match(problems, /bazibo-test-build-unlocked/);
    assert.match(problems, /Testversie: alles ontgrendeld/);
    assert.match(problems, /Test build: everything unlocked/);
    assert.match(problems, /cache name/);
    // the lab pages (tools/lab/) are in the acceptance copy, and the guard would stop them anywhere else
    assert.equal(readFileSync(join(site, 'lab/aanraken.html'), 'utf8'), read('tools/lab/aanraken.html'));
    for (const f of ['zand.html', 'zand.js', 'zand.css']) assert.equal(readFileSync(join(site, `lab/${f}`), 'utf8'), read(`tools/lab/${f}`), `the Zandtest's ${f}`);
    // the two try-outs of docs/plans/designs-2026-12b.md: Zoek de verschillen and Zoek de weg, with their generators
    for (const f of ['verschillen.html', 'verschillen.js', 'verschillen.css', 'verschillen-gen.js', 'verschillen-dom.js', 'weg.html', 'weg.js', 'weg.css', 'weg-gen.js']) {
      assert.equal(readFileSync(join(site, `lab/${f}`), 'utf8'), read(`tools/lab/${f}`), `the lab page's ${f}`);
    }
    assert.match(problems, /lab: the acceptance site's lab pages/);
    // the other files are the app's own, unchanged
    assert.equal(readFileSync(join(site, 'js/main.js'), 'utf8'), read('web/js/main.js'));
    // and the worker's per-file hashes are those of the staged files (else its install stops on
    // the replaced test-build.js and robots.txt, as on acceptance on 7 Dec 2026)
    const swSrc = readFileSync(join(site, 'sw.js'), 'utf8');
    assert.deepEqual(currentHashes(swSrc), expectedHashes(assets(swSrc), site));
    assert.notEqual(currentHashes(swSrc)['js/test-build.js'], currentHashes()['js/test-build.js']);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

test('the guard looks for the marker and the badge in both languages, never the short toggle words', () => {
  const n = needles();
  assert.ok(n.includes(ON.marker));
  for (const lang of ['nl', 'en', 'de']) {
    assert.ok(n.includes(ON.strings[lang]['testBuild.badge']));
    assert.ok(!n.includes(ON.strings[lang]['testBuild.off']));
  }
  assert.equal(ON.unlocked, true);
});

test('only the accept and preview jobs stage the test build; promote ships web/ as it is', () => {
  const ci = read('.github/workflows/ci.yml');
  const jobs = ci.slice(ci.indexOf('\njobs:\n')).split(/\n  (?=[A-Za-z_][A-Za-z0-9_-]*:\s*(?:#.*)?\n)/).slice(1);
  assert.ok(jobs.length >= 5, `found ${jobs.length} jobs in ci.yml`);
  const staging = jobs.filter((j) => /stage-accept|test-build\.on/.test(j)).map((j) => j.split(':')[0].trim());
  assert.deepEqual(staging.sort(), ['accept', 'preview']);
  assert.match(ci, /node tools\/check-no-test-build\.mjs web/);
  const promote = read('.github/workflows/promote.yml');
  assert.doesNotMatch(promote, /stage-accept|test-build\.on/);
  // production: the promoted commit's web/ as it is (tools/stage-prod.sh adds only Cloudflare's
  // _headers and _redirects), checked again after staging
  assert.match(promote, /tools\/stage-prod\.sh "\$RUNNER_TEMP\/site" promoted\/web\n/);
  assert.match(promote, /if \[ -f promoted\/web\/js\/test-build\.js \]; then\n\s+node tools\/check-no-test-build\.mjs "\$RUNNER_TEMP\/site"\n/);
  assert.doesNotMatch(read('tools/stage-prod.sh').replace(/^#.*\n/gm, ''), /stage-accept|test-build/);
  // the kill switch ships production's web/ with one flag off, checked before it goes
  assert.match(promote, /node tools\/check-no-test-build\.mjs prod\/web\n/);
  const others = readdirSync(join(ROOT, '.github/workflows')).filter((f) => /\.ya?ml$/.test(f) && f !== 'ci.yml');
  assert.ok(others.includes('promote.yml') && others.includes('ios.yml'));
  for (const wf of others) assert.doesNotMatch(read(`.github/workflows/${wf}`), /stage-accept|test-build\.on/, wf);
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
  assert.match(wf, /for n in "\$1" "\$alias"; do\n\s+case "\$n" in ''\|main\|accept\|production\|preview\|ig-\*\) return 0;;/);
  assert.match(wf, /select\(\.environment == "preview"\)/);
  assert.match(wf, /head\.repo\.full_name == github\.repository/);
});

// The separate preview (Mark, 21 Dec 2026: "Kun je die op aparte preview-url maken?"): the flags in tools/preview-flags.txt are
// false in web/ (players and accept never see them) and 'test' only in the copy tools/stage-accept.sh --preview stages.
test('the separate preview: its flags are false in web/, on only in the --preview copy, deployed after accept to branch preview', () => {
  const flags = read('tools/preview-flags.txt').split('\n').map((l) => l.replace(/#.*/, '').trim()).filter(Boolean);
  for (const f of flags) assert.equal(RELEASE[f], false, `${f} must be false in release.js (the preview turns it on)`);
  const out = mkdtempSync(join(tmpdir(), 'bazibo-preview-'));
  try {
    const site = join(out, 'site');
    execFileSync('sh', [join(ROOT, 'tools/stage-accept.sh'), site, '--preview']);
    const rel = readFileSync(join(site, 'js/release.js'), 'utf8');
    for (const f of flags) assert.match(rel, new RegExp(`^  '${f}': 'test',`, 'm'), f);
    // nothing else changed in release.js, and the rest of the app is web/'s own
    const strip = (x) => x.replace(new RegExp(`^  '(${flags.join('|')})': (false|'test'),`, 'gm'), '');
    assert.equal(strip(rel), strip(read('web/js/release.js')));
    assert.equal(readFileSync(join(site, 'js/main.js'), 'utf8'), read('web/js/main.js'));
    const swSrc = readFileSync(join(site, 'sw.js'), 'utf8');
    assert.deepEqual(currentHashes(swSrc), expectedHashes(assets(swSrc), site));
    // the plain acceptance copy keeps them false
    const acc = join(out, 'accept');
    execFileSync('sh', [join(ROOT, 'tools/stage-accept.sh'), acc]);
    assert.equal(readFileSync(join(acc, 'js/release.js'), 'utf8'), read('web/js/release.js'));
    assert.throws(() => execFileSync('sh', [join(ROOT, 'tools/stage-accept.sh'), join(out, 'x'), '--other'], { stdio: 'ignore' }));
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
  const ci = read('.github/workflows/ci.yml');
  assert.match(ci, /tools\/stage-accept\.sh "\$RUNNER_TEMP\/preview" --preview\n\s+npx --yes wrangler@[\d.]+ pages deploy "\$RUNNER_TEMP\/preview" --project-name bazibo-accept \\\n\s+--branch preview /);
  assert.match(ci, /case "\$alias" in ig-\*\|preview\)/);
});

test('the flag file passes only as the one line and // comments (no block-comment tricks)', () => {
  assert.equal(flagFileOk(read('web/js/test-build.js')), true);
  assert.equal(flagFileOk('// a note\n\nexport const TEST_BUILD = null;\n'), true);
  assert.equal(flagFileOk(read('tools/test-build.on.js')), false);
  // a /* in a // comment paired with a */ in a template literal (agy's review, 5 Dec 2026)
  assert.equal(flagFileOk('// /*\nexport const TEST_BUILD = { unlocked: true };\nconst _ = `*/\nexport const TEST_BUILD = null;/*`;\n// */\n'), false);
  assert.equal(flagFileOk('/* x */ export const TEST_BUILD = null;'), false);
  assert.equal(flagFileOk('// x\u2028export const TEST_BUILD = { unlocked: true };\nexport const TEST_BUILD = null;'), false);
  assert.equal(flagFileOk('// x\rexport const T = 1;\nexport const TEST_BUILD = null;'), false);
  assert.equal(flagFileOk('export const TEST_BUILD = null;\nexport const TEST_BUILD2 = 1;'), false);
  assert.equal(flagFileOk(''), false);
});

test('the guard reads a symlinked file and refuses a symlinked folder', () => {
  const out = mkdtempSync(join(tmpdir(), 'bazibo-guard-'));
  try {
    const site = join(out, 'web');
    cpSync(join(ROOT, 'web'), site, { recursive: true });
    symlinkSync(join(ROOT, 'tools/test-build.on.js'), join(site, 'js', 'extra.js'));
    assert.match(checkDir(site).join('\n'), /extra\.js: carries the test build/);
    unlinkSync(join(site, 'js', 'extra.js'));
    symlinkSync(join(ROOT, 'tools'), join(site, 'tools-link'));
    assert.match(checkDir(site).join('\n'), /tools-link: a symlink/);
    unlinkSync(join(site, 'tools-link'));
    assert.deepEqual(checkDir(site), []);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

// Release flags set to 'test' (release.js): on in the test builds only. A build that ships must have
// every one of them off on every host, and CI checks the promote artifact (git's web/) for it.
test("the guard: every 'test' release flag is off in web/, and the acceptance copy is caught", async () => {
  assert.deepEqual(await checkFlags(join(ROOT, 'web')), []);
  const out = mkdtempSync(join(tmpdir(), 'bazibo-flags-'));
  try {
    const site = join(out, 'site');
    execFileSync('sh', [join(ROOT, 'tools/stage-accept.sh'), site]);
    const problems = (await checkFlags(site)).join('\n');
    // (the kill job runs npm test with one flag killed: only the flags that are 'test' now)
    const tests = Object.keys(RELEASE).filter((k) => RELEASE[k] === 'test');
    if (tests.length) assert.match(problems, /TEST_ON can be true \(hosts: bazibo-accept\.pages\.dev/);
    for (const f of tests) assert.match(problems, new RegExp(`the 'test' flag ${f} is on in a build that ships`));
    // web/ with main.js no longer resolving the flags with TEST_ON is caught too
    const copy = join(out, 'web');
    cpSync(join(ROOT, 'web'), copy, { recursive: true });
    const main = join(copy, 'js/main.js');
    const src = readFileSync(main, 'utf8');
    if (tests.length) {
      for (const bad of [src.replace(/, TEST_ON\);/, ', true);'), src.replace(/^const TEST_ON = testBuildOn\(TEST_BUILD,[^\n]*$/m, 'const TEST_ON = true;'), src.replace(/^(const RELEASE_FLAGS = resolveFlags\()/m, '// $1'), src.replace('useFlags(RELEASE_FLAGS, TEST_ON);', 'useFlags(RELEASE);'), src.replace('useFlags(RELEASE_FLAGS, TEST_ON);', 'useFlags(RELEASE_FLAGS, true);')]) {
        assert.notEqual(bad, src);
        writeFileSync(main, bad);
        assert.match((await checkFlags(copy)).join('\n'), /main\.js/, bad.slice(0, 0));
      }
    }
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
  const ci = read('.github/workflows/ci.yml');
  assert.match(ci, /git archive HEAD web \| tar -x -C \/tmp\/promote\n\s+node tools\/check-no-test-build\.mjs \/tmp\/promote\/web\n/);
});
