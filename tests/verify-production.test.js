// The automatic check after a promote (tools/prod-facts.mjs, tools/verify-production.py,
// .github/workflows/verify-production.yml; Mark, 7 Dec 2026: "liefst geautomatiseerd"). The browser
// part is rehearsed by the smoke part verify-prod, never on production.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { swVersion, shownGames, shownTiles, previousProd } from '../tools/prod-facts.mjs';
import { GAMES } from '../web/js/games.js';
import { RELEASE, released, resolveFlags } from '../web/js/release.js';
import { currentVersion } from '../tools/sw-version.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const A = 'a'.repeat(40);
const B = 'b'.repeat(40);
const C = 'c'.repeat(40);

test('the facts of a commit: its cache name and the games a player sees (a test flag is off)', async () => {
  // a checkout where one game is false and one 'test', and one from before the release flags
  const fake = mkdtempSync(join(tmpdir(), 'bz-facts-'));
  try {
    mkdirSync(join(fake, 'web/js'), { recursive: true });
    writeFileSync(join(fake, 'web/js/games.js'), "export const GAMES = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];\n");
    assert.deepEqual(await shownGames(fake), ['a', 'b', 'c'], 'no release.js: every game');
    writeFileSync(join(fake, 'web/js/release.js'), readFileSync(new URL('../web/js/release.js', import.meta.url), 'utf8').replace(/export const RELEASE = Object\.freeze\(\{[\s\S]*?\}\);/, "export const RELEASE = Object.freeze({ b: false, c: 'test' });"));
    assert.deepEqual(await shownGames(fake), ['a'], "false and 'test' are off in production");
    // a game with books has a tile per book whose flag is on, none of its own (Verhalen's Boekenplank, #351);
    // a directory of its own, since an imported module is cached by its path
    const fake2 = join(fake, 'books');
    mkdirSync(join(fake2, 'web/js'), { recursive: true });
    writeFileSync(join(fake2, 'web/js/games.js'), "const shelves = [{ id: 'w' }, { id: 'x', flag: 'b' }, { id: 'y', flag: 'd' }];\nexport const GAMES = [{ id: 'a' }, { id: 'e', booksShown: (on) => shelves.filter((s) => !s.flag || on(s.flag) === true) }];\n");
    writeFileSync(join(fake2, 'web/js/release.js'), readFileSync(new URL('../web/js/release.js', import.meta.url), 'utf8').replace(/export const RELEASE = Object\.freeze\(\{[\s\S]*?\}\);/, "export const RELEASE = Object.freeze({ b: 'test', d: true });"));
    assert.deepEqual(await shownGames(fake2), ['a', 'e']);
    assert.equal(await shownTiles(fake2), 3, "a, and e's books w and y ('test' is off)");
  } finally {
    rmSync(fake, { recursive: true, force: true });
  }
  assert.equal(swVersion(read('web/sw.js')), currentVersion());
  assert.equal(swVersion('// nothing'), null);
  const shown = await shownGames(ROOT);
  assert.deepEqual(shown, GAMES.filter((g) => released(g.id, resolveFlags(RELEASE, false))).map((g) => g.id));
  assert.ok(shown.length >= 30);
  // the tiles: a game with books counts its books (main.js tilesOf), every other game one tile
  const on = resolveFlags(RELEASE, false);
  const books = GAMES.filter((g) => released(g.id, on) && g.booksShown).reduce((n, g) => n + g.booksShown((f) => released(f, on)).length, 0);
  assert.equal(await shownTiles(ROOT), shown.length - GAMES.filter((g) => released(g.id, on) && g.booksShown).length + books);
});

test('the rollback goes to the newest production commit that is not the current one', () => {
  const tags = [`prod/2026-12-07T120000Z ${A}`, `prod/2026-12-06T051430Z ${B}`, `prod/2026-12-06T000345Z ${C}`];
  assert.equal(previousProd(tags, A), B);
  assert.equal(previousProd([`prod/x ${A}`, `prod/y ${A}`, `prod/z ${C}`], A), C, 'the same commit tagged twice is skipped');
  assert.equal(previousProd([`prod/x ${A}`], A), null);
  assert.equal(previousProd([`kill/verf ${B}`, `prod/x nonsense`], A), null, 'only prod/* tags with a full sha');
});

test('the workflow: after every green promote, checks production, rolls back once, tells Mark', () => {
  const wf = read('.github/workflows/verify-production.yml');
  assert.match(wf, /workflow_run:\n\s+workflows: \[promote\]\n\s+types: \[completed\]/);
  assert.match(wf, /github\.event\.workflow_run\.conclusion == 'success'/);
  assert.match(wf, /node tools\/prod-facts\.mjs \/tmp\/prod/);
  assert.match(wf, /python tools\/verify-production\.py --version "\$VERSION" --tiles "\$TILES"/);
  // never a loop on bazibo.nl: one wait, then the tool's own few sw.js requests
  assert.match(wf, /sleep 60\n/);
  assert.doesNotMatch(wf, /while .*bazibo\.nl/);
  assert.match(wf, /permissions:\n\s+contents: read\n\s+actions: write[^\n]*\n\s+issues: write/);
  assert.match(wf, /!contains\(github\.event\.workflow_run\.display_title, '\(dry run\)'\)/, 'a dry run deploys nothing');
  assert.match(wf, /node tools\/prod-facts\.mjs --decide/);
  assert.match(wf, /wait "\$pw"/, 'a failed Playwright install fails the job instead of looking like a broken site');
  assert.ok(wf.indexOf('gh issue create') < wf.indexOf('gh workflow run promote.yml'), 'the issue (the loop breaker) before the rollback');
  // promote.yml itself is not touched by this check
  assert.doesNotMatch(read('.github/workflows/promote.yml'), /verify-production/);
});

// The step that decides and acts, run for real in bash (-eo pipefail, as GitHub runs it) with a
// stand-in gh and git: the rehearsal of the rollback without touching production or GitHub.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, chmodSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

function stepScript() {
  const wf = read('.github/workflows/verify-production.yml');
  const at = wf.indexOf('- name: roll back and tell Mark');
  const run = wf.indexOf('run: |\n', at) + 'run: |\n'.length;
  return wf.slice(run).split('\n').map((l) => l.slice(10)).join('\n');
}

function rehearse(env) {
  const dir = mkdtempSync(join(tmpdir(), 'bz-verify-'));
  const log = join(dir, 'log');
  try {
    writeFileSync(join(dir, 'gh'), `#!/bin/bash\necho "gh $*" >> "${log}"\ncase "$1 $2" in "issue list") case "$*" in *auto-rollback*) echo "$FAKE_OPEN";; *) echo "$FAKE_EXISTING";; esac;; esac\nexit 0\n`);
    writeFileSync(join(dir, 'git'), `#!/bin/bash\necho "git $*" >> "${log}"\n[ "$1" = rev-parse ] && echo "$FAKE_PROD_NOW"\nexit 0\n`);
    chmodSync(join(dir, 'gh'), 0o755);
    chmodSync(join(dir, 'git'), 0o755);
    writeFileSync(join(dir, 'problems.md'), '- https://bazibo.nl/: the home screen never got ready\n');
    const script = stepScript().replaceAll('/tmp/problems.md', join(dir, 'problems.md')).replaceAll('/tmp/issue.md', join(dir, 'issue.md')).replaceAll('/tmp/decision', join(dir, 'decision'));
    let code = 0;
    try {
      execFileSync('bash', ['-eo', 'pipefail', '-c', script], {
        cwd: ROOT,
        env: { PATH: `${dir}:${process.env.PATH}`, GITHUB_REPOSITORY: 'MWest2020/bazibo', GITHUB_STEP_SUMMARY: join(dir, 'summary'), RUN_URL: 'https://x/run', EVENT: 'workflow_run', KIND: 'promote', PROD: A, PREV: B, FAKE_PROD_NOW: A, MIRROR_EXIT: '0', FAKE_OPEN: '', FAKE_EXISTING: '', ...env },
        stdio: 'pipe',
      });
    } catch (e) {
      code = e.status;
    }
    const calls = readFileSync(log, 'utf8').split('\n').filter((l) => l.startsWith('gh issue') || l.startsWith('gh workflow'));
    let issue = '';
    try {
      issue = readFileSync(join(dir, 'issue.md'), 'utf8');
    } catch {
      /* none written */
    }
    return { code, calls, issue };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('rehearsal: a failed check opens the issue first, then starts promote.yml with the previous production', () => {
  const r = rehearse({ TOOL_EXIT: '3' });
  assert.equal(r.code, 1, 'the run turns red');
  const create = r.calls.findIndex((c) => c.startsWith('gh issue create'));
  const run = r.calls.findIndex((c) => c.startsWith('gh workflow run'));
  assert.ok(create >= 0 && run > create, `issue before rollback: ${r.calls.join(' | ')}`);
  assert.match(r.calls[run], new RegExp(`promote\\.yml -R MWest2020/bazibo --ref main -f sha=${B}`));
  assert.match(r.calls[create], /--label waiting-on-mark,auto-rollback,verify-production/);
  assert.match(r.issue, /\*\*Default:\*\* productie wordt automatisch teruggezet/);
  assert.match(r.issue, /the home screen never got ready/);
});

test('rehearsal: no rollback when one is already waiting, after a kill, by hand, on a broken tool, or when production moved on', () => {
  for (const [env, why] of [
    [{ TOOL_EXIT: '3', FAKE_OPEN: '240' }, 'already waiting'],
    [{ TOOL_EXIT: '3', KIND: 'kill' }, 'kill'],
    [{ TOOL_EXIT: '3', EVENT: 'workflow_dispatch', BY_HAND_ROLLBACK: 'false' }, 'by hand'],
    [{ TOOL_EXIT: '2' }, 'broke'],
    [{ TOOL_EXIT: '1' }, 'a Python crash exits 1'],
    [{ TOOL_EXIT: '' }, 'no result at all'],
    [{ TOOL_EXIT: '3', FAKE_PROD_NOW: C }, 'moved on'],
    [{ TOOL_EXIT: '0', MIRROR_EXIT: '1' }, 'mirror'],
  ]) {
    const r = rehearse(env);
    assert.equal(r.code, 1, why);
    assert.ok(!r.calls.some((c) => c.startsWith('gh workflow run')), `${why}: no rollback (${r.calls.join(' | ')})`);
    assert.ok(r.calls.some((c) => c.startsWith('gh issue create')), `${why}: Mark hears of it`);
    assert.match(r.issue, /niets automatisch gedaan/, why);
  }
  const fine = rehearse({ TOOL_EXIT: '0' });
  assert.deepEqual([fine.code, fine.calls.filter((c) => !c.startsWith('gh issue list'))], [0, []], 'a passing check does nothing');
  const again = rehearse({ TOOL_EXIT: '3', KIND: 'kill', FAKE_EXISTING: '241' });
  assert.ok(again.calls.some((c) => c.startsWith('gh issue comment 241')), 'a second report goes on the open issue');
});

test('decide(): every branch', async () => {
  const { decide } = await import('../tools/prod-facts.mjs');
  const base = { toolExit: 3, mirrorExit: 0, event: 'workflow_run', byHandRollback: false, kind: 'promote', openIssue: '', prev: B, prod: A, prodNow: A };
  assert.equal(decide(base).action, 'rollback');
  assert.equal(decide({ ...base, event: 'workflow_dispatch', byHandRollback: true }).action, 'rollback');
  assert.equal(decide({ ...base, prev: '' }).action, 'report');
  assert.equal(decide({ ...base, toolExit: 0 }).action, 'none');
  assert.equal(decide({ ...base, toolExit: 0, mirrorExit: 1 }).action, 'report');
  assert.equal(decide({ ...base, toolExit: 137 }).action, 'report');
  assert.equal(decide({ ...base, toolExit: 1 }).action, 'report', 'exit 1 is a Python crash, never a rollback');
  assert.equal(decide({ ...base, toolExit: NaN }).action, 'report');
});
