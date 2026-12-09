// A git merge driver for web/sw.js (#245): every PR that changes web/ restamps VERSION and HASHES, so
// merging main into a branch conflicted on those lines every time, even when the two sides changed
// different files. This driver merges sw.js without its stamp (VERSION and the HASHES block taken
// out of all three versions), so only a real change to the worker's code or its ASSETS list can
// conflict, then puts a stamp back: VERSION of ours, and per file the hash of the side that changed it
// (ours when both did, a placeholder for a new file without one).
// That stamp is stale on purpose until `npm run stamp`: the driver cannot know the merged files yet
// (git writes them after its drivers ran). tools/githooks/post-merge restamps after a merge that
// completed; `npm test` fails on any stale stamp, so a wrong one never reaches main or production.
// Nothing here runs in CI, on a server or in a build: it only changes how a local `git merge` treats
// web/sw.js. Set up once per clone with `tools/git-setup.sh` (.gitattributes names the driver).
//   node tools/merge-sw.mjs <base> <ours> <theirs> [<path>]   (git passes %O %A %B %P)
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { assets, currentHashes, withHashes } from './sw-version.mjs';

const VERSION_RE = /^const VERSION = '[^']*';$/m;
const HASHES_RE = /const HASHES = \{[\s\S]*?\};/;
const NO_STAMP = "const VERSION = 'unstamped';";
const PLACEHOLDER = '0000000000000000';

/** sw.js without its stamp: the same file with VERSION and the HASHES block emptied. */
export function unstamped(src) {
  if (!VERSION_RE.test(src) || !HASHES_RE.test(src)) throw new Error('no VERSION line or HASHES block');
  return src.replace(VERSION_RE, NO_STAMP).replace(HASHES_RE, 'const HASHES = {\n};');
}

/** The merged code with a stamp again: VERSION of ours; per ASSETS entry the hash of the side that
 *  changed it from the base (ours when both did or neither), else the one side that has it, else a placeholder. */
export function restamped(merged, base, ours, theirs) {
  const version = ours.match(VERSION_RE)[0];
  const [o, a, b] = [base, ours, theirs].map((src) => currentHashes(src) || {});
  const pick = (f) => (a[f] !== undefined && a[f] !== o[f] ? a[f] : b[f] !== undefined && b[f] !== o[f] ? b[f] : a[f] ?? b[f] ?? PLACEHOLDER);
  return withHashes(merged.replace(NO_STAMP, () => version), Object.fromEntries(assets(merged).map((f) => [f, pick(f)])));
}

/** Merge three versions of sw.js: { text, conflicts } (conflicts > 0: text has git's conflict markers). */
export function mergeSw(base, ours, theirs) {
  const dir = mkdtempSync(join(tmpdir(), 'merge-sw-'));
  try {
    const [o, a, b] = ['base', 'ours', 'theirs'].map((n) => join(dir, n));
    writeFileSync(o, unstamped(base));
    writeFileSync(a, unstamped(ours));
    writeFileSync(b, unstamped(theirs));
    let conflicts = 0;
    try {
      execFileSync('git', ['merge-file', '-L', 'ours', '-L', 'base', '-L', 'theirs', a, o, b], { stdio: 'pipe' });
    } catch (e) {
      if (typeof e.status !== 'number' || e.status < 0 || e.status > 127) throw e;
      conflicts = e.status; // git merge-file: the number of conflicts
    }
    const text = readFileSync(a, 'utf8');
    return { text: conflicts ? text : restamped(text, base, ours, theirs), conflicts };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// run as git's driver (a path that needs encoding must not make it do nothing: git would take ours)
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [base, ours, theirs, path = 'web/sw.js'] = process.argv.slice(2);
  const read = (f) => readFileSync(f, 'utf8');
  let out;
  try {
    out = mergeSw(read(base), read(ours), read(theirs));
  } catch (e) {
    console.error(`merge-sw: ${path}: ${e.message}; left to git's own merge`);
    // the plain three-way merge, as without this driver
    try {
      execFileSync('git', ['merge-file', '-L', 'ours', '-L', 'base', '-L', 'theirs', ours, base, theirs], { stdio: 'pipe' });
      process.exit(0);
    } catch (err) {
      process.exit(typeof err.status === 'number' && err.status > 0 ? 1 : 2);
    }
  }
  writeFileSync(ours, out.text);
  if (out.conflicts) {
    console.error(`merge-sw: ${path}: ${out.conflicts} conflict(s) in the worker's code or ASSETS (VERSION and HASHES emptied); after resolving: npm run stamp fills them`);
    process.exit(1);
  }
  console.error(`merge-sw: ${path} merged without its stamp; it is restamped after the merge (tools/githooks/post-merge), or run: npm run stamp`);
}
