// tools/merge-sw.mjs, the merge driver for web/sw.js (#245): a merge of main into a branch no longer
// conflicts on the stamp alone, still conflicts on real changes to the worker, and never claims a
// stamp is right (npm run stamp after the merge; sw.test.js fails on a stale one).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mergeSw, unstamped } from '../tools/merge-sw.mjs';
import { currentHashes, currentVersion } from '../tools/sw-version.mjs';

const SW = readFileSync(new URL('../web/sw.js', import.meta.url), 'utf8');
const DRIVER = new URL('../tools/merge-sw.mjs', import.meta.url).pathname;
const files = Object.keys(currentHashes(SW));
const [x, y] = [files.find((f) => f.startsWith('games/dammen/')), files.find((f) => f.startsWith('games/piano/'))];

/** sw.js with another VERSION and some files' hashes changed (what `npm run stamp` does on a branch). */
function stamped(src, version, changes) {
  let out = src.replace(/^const VERSION = '[^']*';$/m, `const VERSION = '${version}';`);
  for (const [f, h] of Object.entries(changes)) out = out.replace(`  '${f}': '${currentHashes(src)[f]}',`, `  '${f}': '${h}',`);
  return out;
}
const ours = stamped(SW, 'bubbels-aaaaaaaaaa', { [x]: '1111111111111111' });
const theirs = stamped(SW, 'bubbels-bbbbbbbbbb', { [y]: '2222222222222222' });

test('merge-sw: two branches that restamped for different files merge without a conflict', () => {
  const { text, conflicts } = mergeSw(SW, ours, theirs);
  assert.equal(conflicts, 0);
  assert.equal(currentVersion(text), 'bubbels-aaaaaaaaaa', 'VERSION of ours: stale until npm run stamp');
  const h = currentHashes(text);
  assert.equal(h[x], '1111111111111111', 'the file ours changed: its hash');
  assert.equal(h[y], '2222222222222222', 'the file theirs changed: its hash');
  assert.deepEqual(Object.keys(h), files, 'every ASSETS entry, in order');
  assert.equal(unstamped(text), unstamped(SW), 'the rest of the worker exactly as it was');
});

test('merge-sw: a change to the worker\'s code on both sides is still a conflict', () => {
  const code = SW.indexOf('const BATCH = 6;');
  assert.ok(code > 0);
  const a = ours.replace('const BATCH = 6;', 'const BATCH = 4;');
  const b = theirs.replace('const BATCH = 6;', 'const BATCH = 8;');
  const { text, conflicts } = mergeSw(SW, a, b);
  assert.equal(conflicts, 1);
  assert.match(text, /<<<<<<< ours\nconst BATCH = 4;\n=======\nconst BATCH = 8;\n>>>>>>> theirs/);
});

test('merge-sw: a file both added to ASSETS at the same place conflicts; one added by one side gets a placeholder hash', () => {
  const add = (src, f) => src.replace("  './',\n", `  './',\n  '${f}',\n`);
  const one = mergeSw(SW, add(ours, 'games/new/a.js'), theirs);
  assert.equal(one.conflicts, 0);
  assert.equal(currentHashes(one.text)['games/new/a.js'], '0000000000000000');
  assert.equal(mergeSw(SW, add(ours, 'games/new/a.js'), add(theirs, 'games/new/b.js')).conflicts, 1);
});

test('merge-sw: through git merge, with the driver set up as tools/git-setup.sh does', () => {
  const dir = mkdtempSync(join(tmpdir(), 'merge-sw-git-'));
  // no global or system config: a signing key, a hooks path or another default branch must not change the test
  const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
  const git = (...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: 'pipe', env });
  try {
    git('init', '-q', '-b', 'main');
    git('config', 'user.email', 'test@example.invalid');
    git('config', 'user.name', 'test');
    mkdirSync(join(dir, 'web'));
    writeFileSync(join(dir, '.gitattributes'), 'web/sw.js merge=bazibo-sw\n');
    const put = (src, msg) => {
      writeFileSync(join(dir, 'web/sw.js'), src);
      git('commit', '-q', '-am', msg);
    };
    writeFileSync(join(dir, 'web/sw.js'), SW);
    git('add', '.');
    git('commit', '-q', '-m', 'base');
    git('checkout', '-q', '-b', 'branch');
    put(ours, 'ours');
    git('checkout', '-q', 'main');
    put(theirs, 'theirs');
    git('checkout', '-q', 'branch');
    // without the driver: the stamp alone conflicts (what every open PR saw after each merge to main)
    assert.throws(() => git('merge', '-q', '--no-edit', 'main'));
    git('merge', '--abort');
    git('config', 'merge.bazibo-sw.driver', `node ${DRIVER} %O %A %B %P`);
    git('merge', '-q', '--no-edit', 'main');
    const merged = readFileSync(join(dir, 'web/sw.js'), 'utf8');
    assert.equal(currentHashes(merged)[x], '1111111111111111');
    assert.equal(currentHashes(merged)[y], '2222222222222222');
    assert.doesNotMatch(merged, /<<<<<<<|>>>>>>>/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('merge-sw: .gitattributes names the driver for web/sw.js only, and the hook and setup exist', () => {
  const attrs = readFileSync(new URL('../.gitattributes', import.meta.url), 'utf8');
  assert.deepEqual(attrs.split('\n').filter((l) => l && !l.startsWith('#')), ['web/sw.js merge=bazibo-sw']);
  const setup = readFileSync(new URL('../tools/git-setup.sh', import.meta.url), 'utf8');
  assert.match(setup, /merge\.bazibo-sw\.driver "node tools\/merge-sw\.mjs %O %A %B %P"/);
  assert.match(readFileSync(new URL('../tools/githooks/post-merge', import.meta.url), 'utf8'), /node tools\/stamp-sw\.mjs/);
});
