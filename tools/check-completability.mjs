#!/usr/bin/env node
// Completability check (AGENTS.md, Hard rules): every game with levels, puzzles or rounds proves in
// tests/<id>.solvable.test.js that every level it ships or generates can be finished.
//
//   node tools/check-completability.mjs
//       Fails when a folder in web/games/ is in neither list of tests/completability.json, when a
//       level game has no tests/<id>.solvable.test.js (unless it is on the 'pending' list of 1 Dec
//       2026), or when a game marked 'none' ships level data (levels.json, puzzles.json).
//   node tools/check-completability.mjs --changed-from <git ref>
//       The same, then runs the solvable test of every level game this branch changes (compared
//       with <ref>) and shows its result, in the job summary on GitHub Actions: the PR's proof that
//       its levels can be finished. A changed game still on 'pending' gets a warning.
import { existsSync, readFileSync, readdirSync, statSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const MANIFEST = 'tests/completability.json';
// files that mean a game has level content: a game that has one cannot be marked 'none'
const LEVEL_DATA = ['levels.json', 'puzzles.json', 'levels.js', 'puzzles.js', 'generate.js', 'rounds.js'];
// 'pending' as it was on 1 Dec 2026 (issue #146): a game can leave it, never join it
const PENDING_1_DEC = new Set(['afval', 'blokken', 'bubbels', 'dogudoku', 'doolhof', 'drums', 'kaart', 'kangoeroe',
  'keuken', 'kermis', 'klok', 'kralen', 'legpuzzel', 'letters', 'memory', 'mollen', 'picturedoku', 'piano',
  'schenken', 'slang', 'treintje', 'verstop', 'winkel']);
const testFile = (id) => `tests/${id}.solvable.test.js`;

const { levels = {}, none = {}, pending = [] } = JSON.parse(readFileSync(join(ROOT, MANIFEST), 'utf8'));
const games = readdirSync(join(ROOT, 'web/games')).filter((d) => statSync(join(ROOT, 'web/games', d)).isDirectory()).sort();

const errors = [];
const warnings = [];
for (const id of games) {
  const inLevels = id in levels;
  const inNone = id in none;
  if (!inLevels && !inNone) {
    errors.push(`web/games/${id}/ is a new game: add it to ${MANIFEST}, under "levels" (with ${testFile(id)}) or under "none" with the reason it has nothing to finish`);
  } else if (inLevels && inNone) {
    errors.push(`${id} is under both "levels" and "none" in ${MANIFEST}`);
  } else if (inNone) {
    const data = LEVEL_DATA.filter((f) => existsSync(join(ROOT, 'web/games', id, f)));
    if (data.length) errors.push(`${id} is under "none" but has ${data.join(' and ')}: move it to "levels" and add ${testFile(id)}`);
  } else if (!existsSync(join(ROOT, testFile(id)))) {
    if (!pending.includes(id)) errors.push(`${id} has levels but no ${testFile(id)}: prove that every level can be finished (a solver or a scripted playthrough with the game's own rules)`);
  } else if (pending.includes(id)) {
    warnings.push(`${id} has ${testFile(id)} now: take it off "pending" in ${MANIFEST} and tick it in issue #146`);
  }
}
for (const id of [...Object.keys(levels), ...Object.keys(none)]) {
  if (!games.includes(id)) warnings.push(`${MANIFEST} names ${id}, which has no folder in web/games/ (yet)`);
}
for (const id of pending) {
  if (!(id in levels)) errors.push(`"pending" in ${MANIFEST} names ${id}, which is not under "levels"`);
  if (!PENDING_1_DEC.has(id)) errors.push(`"pending" in ${MANIFEST} names ${id}, which was not on it on 1 Dec 2026: a new level game comes with ${testFile(id)}`);
}

const pendingNow = pending.filter((id) => id in levels && !existsSync(join(ROOT, testFile(id))));
console.log(`completability: ${games.length} games, ${Object.keys(levels).length} with levels, ${Object.keys(none).length} without; ` +
  `${pendingNow.length} level games still without ${testFile('<id>')} (issue #146): ${pendingNow.join(', ') || 'none'}`);

const gh = !!process.env.GITHUB_ACTIONS;
const summary = (text) => { if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`); };
for (const w of warnings) console.log(gh ? `::warning::${w}` : `warning: ${w}`);
for (const e of errors) console.log(gh ? `::error::${e}` : `error: ${e}`);
if (errors.length) process.exit(1);

const at = process.argv.indexOf('--changed-from');
if (at === -1) process.exit(0);
const base = process.argv[at + 1];
if (!base) { console.error('usage: --changed-from <git ref>'); process.exit(2); }

// The level games this branch touches: their folder, or their test files.
const changed = execFileSync('git', ['diff', '--name-only', `${base}...HEAD`], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
const touched = [...new Set(changed.flatMap((f) => {
  const m = f.match(/^web\/games\/([^/]+)\//) || f.match(/^tests\/([a-z0-9-]+?)(?:\.solvable)?\.test\.js$/);
  return m && m[1] in levels ? [m[1]] : [];
}))].sort();

if (!touched.length) {
  console.log('completability: this branch changes no level game');
  process.exit(0);
}
summary('## Completability: the level games this PR changes\n');
let failed = false;
for (const id of touched) {
  const file = testFile(id);
  if (!existsSync(join(ROOT, file))) {
    const w = `${id} changes, but has no ${file} yet (issue #146): if this PR adds or changes ${id}'s levels, add the file in this PR`;
    console.log(gh ? `::warning::${w}` : `warning: ${w}`);
    summary(`- **${id}**: no \`${file}\` yet (issue #146)`);
    continue;
  }
  const run = spawnSync(process.execPath, ['--test', file], { cwd: ROOT, encoding: 'utf8' });
  const out = `${run.stdout}${run.stderr}`;
  const tail = out.split('\n').filter((l) => /^# (tests|pass|fail)\b|^not ok/.test(l)).join('; ');
  console.log(`\n=== ${file}\n${out}`);
  if (run.status === 0) summary(`- **${id}**: \`${file}\` passes (${tail})`);
  else { failed = true; summary(`- **${id}**: \`${file}\` FAILS (${tail})`); }
}
process.exit(failed ? 1 : 0);
