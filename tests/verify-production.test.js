// The automatic check after a promote (tools/prod-facts.mjs, tools/verify-production.py,
// .github/workflows/verify-production.yml; Mark, 7 Dec 2026: "liefst geautomatiseerd"). The browser
// part is rehearsed by the smoke part verify-prod, never on production.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { swVersion, shownGames, previousProd } from '../tools/prod-facts.mjs';
import { GAMES } from '../web/js/games.js';
import { RELEASE, released, resolveFlags } from '../web/js/release.js';
import { currentVersion } from '../tools/sw-version.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const A = 'a'.repeat(40);
const B = 'b'.repeat(40);
const C = 'c'.repeat(40);

test('the facts of a commit: its cache name and the games a player sees (a test flag is off)', async () => {
  assert.equal(swVersion(read('web/sw.js')), currentVersion());
  assert.equal(swVersion('// nothing'), null);
  const shown = await shownGames(ROOT);
  assert.deepEqual(shown, GAMES.filter((g) => released(g.id, resolveFlags(RELEASE, false))).map((g) => g.id));
  assert.ok(shown.length >= 30);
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
  // the rollback: by hand only when asked, never after a kill, at most one until a person looked
  assert.match(wf, /\[ "\$EVENT" = workflow_dispatch \] && \[ "\$BY_HAND_ROLLBACK" != true \]/);
  assert.match(wf, /\[ "\$KIND" = kill \]/);
  assert.match(wf, /--label auto-rollback --state open/);
  assert.match(wf, /gh workflow run promote\.yml -R "\$GITHUB_REPOSITORY" --ref main -f sha="\$PREV"/);
  assert.match(wf, /labels="waiting-on-mark,auto-rollback"/);
  assert.match(wf, /\*\*Default:\*\*/);
  // promote.yml itself is not touched by this check
  assert.doesNotMatch(read('.github/workflows/promote.yml'), /verify-production/);
});
