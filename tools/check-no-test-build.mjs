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
//   - any file carries the test build's marker or its words (the badge, the Settings text);
//   - sw.js has the test build's cache name (…-test).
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

/** What gives the test build away: its marker, and its badge and Settings text in both languages. */
export function needles() {
  const words = Object.values(ON.strings).flatMap((table) => TELLS.map((k) => table[k]));
  return [ON.marker, ...words];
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
export function flagFileOk(src) {
  if (/[\r\u2028\u2029]/.test(src)) return false;
  const code = src.split('\n').filter((l) => l.trim() && !/^\s*\/\//.test(l));
  return code.length === 1 && code[0] === 'export const TEST_BUILD = null;';
}

/** The problems in one build dir; [] when it is clean. */
export function checkDir(dir) {
  const problems = [];
  const flag = join(dir, 'js', 'test-build.js');
  if (!existsSync(join(dir, 'index.html')) || !existsSync(flag)) {
    return [`${dir}: not a build of the app (no index.html or js/test-build.js); check the path`];
  }
  if (!flagFileOk(readFileSync(flag, 'utf8'))) problems.push(`${show(flag)}: must be exactly \`export const TEST_BUILD = null;\` in a build that ships`);
  const look = needles().map((n) => [n, Buffer.from(n, 'utf8')]);
  for (const f of files(dir, problems)) {
    const buf = readFileSync(f);
    for (const [n, b] of look) if (buf.includes(b)) problems.push(`${show(f)}: carries the test build (${JSON.stringify(n)})`);
  }
  const sw = join(dir, 'sw.js');
  if (existsSync(sw) && /const VERSION = '[^']*-test';/.test(readFileSync(sw, 'utf8'))) problems.push(`${show(sw)}: the test build's cache name`);
  return problems;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dirs = process.argv.slice(2);
  const all = (dirs.length ? dirs : [join(ROOT, 'web')]).flatMap((d) => checkDir(resolve(d)));
  if (all.length) {
    console.error('A build that ships carries the test build (docs/how-to/test-links.md):');
    for (const p of all) console.error(` - ${p}`);
    process.exit(1);
  }
  console.log(`no test build in ${(dirs.length ? dirs : ['web']).join(', ')}`);
}
