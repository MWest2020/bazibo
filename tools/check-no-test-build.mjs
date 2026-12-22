#!/usr/bin/env node
// Guard: a build that ships to players never carries the test build (Mark, 5 Dec 2026: the acceptance
// site and the PR previews come unlocked, production and the store apps never).
//
//   node tools/check-no-test-build.mjs [dir ...]     default: web/
//
// A dir is a build of the app as it ships: web/ (what promote.yml stages for Cloudflare Pages and what
// the branch `production` gives bazibo.nl), android/app/src/main/assets/public after `cap sync
// android` (the fastlane build lane), ios/App/App/public after `cap sync ios` (ios.yml). It fails when
//   - js/test-build.js is anything but `export const TEST_BUILD = null;` and `//` comment lines;
//   - any file carries the test build's marker or its words (the badge, the Settings text), or the red marks of the
//     acceptance site (css/test-marks.css, or its marker bazibo-accept-marks);
//   - js/partner-build.js (if there) is anything but `export const PARTNER_BUILD = null;` and comments:
//     the partner flavour's full version (docs/how-to/partner-apk.md) never reaches the web or Play;
//   - sw.js has the test build's cache name (…-test);
//   - it has a lab/ folder (tools/lab/: try-outs for a design, staged into the acceptance copy only);
//   - a release flag set to 'test' (web/js/release.js: on in the test builds only) would be on there,
//     on any host: it imports that build's own release.js, test-build.js and test-unlock.js, and
//     main.js must resolve the flags with TEST_ON (checkFlags).
// tools/stage-accept.sh makes the one copy that may have them (tests/test-build.test.js proves this
// guard catches that copy).
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEST_BUILD as ON } from './test-build.on.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const show = (f) => (relative(ROOT, f).startsWith('..') ? f : relative(ROOT, f));

// its own sentences (the short toggle words, "Op slot" / "Locked", are everyday words in the games)
const TELLS = ['testBuild.badge', 'testBuild.badgeLocked', 'testBuild.text'];

// the red marks' stylesheet (tools/test-marks.css, css/test-marks.css in the acceptance copy only) and its own marker
export const MARKS_FILE = join('css', 'test-marks.css');
export const MARKS_MARKER = 'bazibo-accept-marks';
// the lab pages (tools/lab/, e.g. the Aanraaktest of docs/plans/designs-2026-12.md): lab/ in the acceptance copy only
export const LAB_DIR = 'lab';

/** What gives the test build away: its marker, its badge and Settings text in both languages, and the red marks'. */
export function needles() {
  const words = Object.values(ON.strings).flatMap((table) => TELLS.map((k) => table[k]));
  return [ON.marker, ...words, MARKS_MARKER];
}

// every file, a symlinked file too (read through the link); a symlinked folder is a problem of its own
function files(dir, problems) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const f = join(dir, d.name);
    if (d.isDirectory()) return files(f, problems);
    if (d.isFile()) return [f];
    if (d.isSymbolicLink()) {
      const st = statSync(f, { throwIfNoEntry: false });
      if (st?.isFile()) return [f];
      problems.push(`${show(f)}: a symlink the guard cannot check; a build that ships has none`);
    }
    return [];
  });
}

// js/test-build.js in a build that ships: `//` comment lines, blank lines and this one line, nothing
// else (no block comments, no other JS line ends that would end a // comment early)
export function flagFileOk(src, line = 'export const TEST_BUILD = null;') {
  if (/[\r\u2028\u2029]/.test(src)) return false;
  const code = src.split('\n').filter((l) => l.trim() && !/^\s*\/\//.test(l));
  return code.length === 1 && code[0] === line;
}

// js/partner-build.js likewise (the partner flavour's full version built in; docs/how-to/partner-apk.md):
// in every build we ship ourselves it is null; only tools/build-partner-apk.sh writes the partner's copy,
// into the partner flavour's own assets, never into web/ or what cap sync copies.
export const PARTNER_NULL = 'export const PARTNER_BUILD = null;';

/** The problems in one build dir; [] when it is clean. */
export function checkDir(dir) {
  const problems = [];
  const flag = join(dir, 'js', 'test-build.js');
  if (!existsSync(join(dir, 'index.html')) || !existsSync(flag)) {
    return [`${dir}: not a build of the app (no index.html or js/test-build.js); check the path`];
  }
  if (!flagFileOk(readFileSync(flag, 'utf8'))) problems.push(`${show(flag)}: must be exactly \`export const TEST_BUILD = null;\` in a build that ships`);
  const partner = join(dir, 'js', 'partner-build.js');
  // a build from before the partner build (9 Dec 2026) has no such file
  if (existsSync(partner) && !flagFileOk(readFileSync(partner, 'utf8'), PARTNER_NULL)) problems.push(`${show(partner)}: must be exactly \`${PARTNER_NULL}\` in a build that ships (the partner's copy lives only in the partner flavour)`);
  if (existsSync(join(dir, LAB_DIR))) problems.push(`${show(join(dir, LAB_DIR))}: the acceptance site's lab pages (tools/lab/) in a build that ships`);
  if (existsSync(join(dir, MARKS_FILE))) problems.push(`${show(join(dir, MARKS_FILE))}: the acceptance site's red marks in a build that ships`);
  const look = needles().map((n) => [n, Buffer.from(n, 'utf8')]);
  for (const f of files(dir, problems)) {
    const buf = readFileSync(f);
    // a page of the acceptance copy (gen-site.mjs --accept) that landed here: its marks or the link to their stylesheet
    if (f.endsWith('.html') && /data-test-flag|test-marks\.css/.test(buf.toString('utf8'))) problems.push(`${show(f)}: carries the acceptance site's red marks`);
    for (const [n, b] of look) if (buf.includes(b)) problems.push(`${show(f)}: carries the test build (${JSON.stringify(n)})`);
  }
  const sw = join(dir, 'sw.js');
  if (existsSync(sw) && /const VERSION = '[^']*-test';/.test(readFileSync(sw, 'utf8'))) problems.push(`${show(sw)}: the test build's cache name`);
  return problems;
}

// every host a build can run on: the players' sites, the acceptance site and its previews, the smoke
// test's own server, the app's (https://localhost, capacitor://localhost)
const HOSTS = ['bazibo.nl', 'www.bazibo.nl', 'mwest2020.github.io', 'bazibo-prod.pages.dev', 'bazibo-accept.pages.dev', 'x.bazibo-accept.pages.dev', '127.0.0.1', 'localhost', ''];

/**
 * The release flags of a build that ships: every flag set to 'test' must be off there on every host.
 * Async (it imports the build's own modules); [] when it is clean or the build has no release flags.
 */
export async function checkFlags(dir) {
  const rel = join(dir, 'js', 'release.js');
  if (!existsSync(rel)) return []; // a build from before the release flags
  // each module read as text (they import nothing), so no module cache and no package.json decide
  const at = (f) => `data:text/javascript,${encodeURIComponent(readFileSync(join(dir, 'js', f), 'utf8'))}`;
  const problems = [];
  let mod;
  let build;
  let unlock;
  try {
    mod = await import(at('release.js'));
    build = await import(at('test-build.js'));
    unlock = existsSync(join(dir, 'js', 'test-unlock.js')) ? await import(at('test-unlock.js')) : null;
  } catch (e) {
    return [`${show(rel)}: could not be imported to check the release flags (${e.message})`];
  }
  const tests = Object.keys(mod.RELEASE || {}).filter((k) => mod.RELEASE[k] === 'test');
  if (!tests.length) return [];
  if (typeof mod.resolveFlags !== 'function' || typeof mod.released !== 'function') return [`${show(rel)}: flags set to 'test' but no resolveFlags/released to read them`];
  if (unlock && typeof unlock.testBuildOn !== 'function') return [`${show(join(dir, 'js', 'test-unlock.js'))}: no testBuildOn to check`];
  const on = HOSTS.filter((host) => [false, true].some((native) => (unlock ? unlock.testBuildOn(build.TEST_BUILD, { host, native }) : !!build.TEST_BUILD)));
  if (build.TEST_BUILD !== null || on.length) problems.push(`${show(join(dir, 'js', 'test-build.js'))}: TEST_ON can be true (hosts: ${on.join(', ') || 'none'}), so the 'test' flags would show`);
  for (const testOn of [false, on.length > 0]) {
    const flags = mod.resolveFlags(mod.RELEASE, testOn);
    for (const f of tests) if (mod.released(f, flags) || mod.released(f)) problems.push(`${show(rel)}: the 'test' flag ${f} is on in a build that ships`);
  }
  const main = join(dir, 'js', 'main.js');
  // main.js: TEST_ON from the build's own test-build.js, the page's flags resolved with it, and used
  const src = existsSync(main) ? readFileSync(main, 'utf8') : '';
  const wired = /^const TEST_ON = testBuildOn\(TEST_BUILD, /m.test(src) && /^const RELEASE_FLAGS = resolveFlags\([^\n]*, TEST_ON\);/m.test(src) && /^useFlags\(RELEASE_FLAGS(?:, TEST_ON)?\);/m.test(src); // the second argument (the red marks) since 18 Dec 2026; an older commit (a roll back, a partner APK) has none
  if (!wired) problems.push(`${show(main)}: the release flags are not resolved with TEST_ON (const TEST_ON = testBuildOn(TEST_BUILD, …), const RELEASE_FLAGS = resolveFlags(…, TEST_ON), useFlags(RELEASE_FLAGS, TEST_ON))`);
  return [...new Set(problems)];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dirs = process.argv.slice(2);
  const list = (dirs.length ? dirs : [join(ROOT, 'web')]).map((d) => resolve(d));
  const all = list.flatMap((d) => checkDir(d));
  for (const d of list) if (existsSync(join(d, 'index.html'))) all.push(...(await checkFlags(d)));
  if (all.length) {
    console.error('A build that ships carries the test build (docs/how-to/test-links.md):');
    for (const p of all) console.error(` - ${p}`);
    process.exit(1);
  }
  console.log(`no test build in ${(dirs.length ? dirs : ['web']).join(', ')}`);
}
