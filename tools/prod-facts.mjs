#!/usr/bin/env node
// What production should look like after a promote, for tools/verify-production.py and
// .github/workflows/verify-production.yml (Mark, 7 Dec 2026: "Ik wil altijd de zekerheid hebben dat
// als we iets deployen, het goed komt ... liefst geautomatiseerd").
//
//   node tools/prod-facts.mjs <checkout>          {"version": "...", "tiles": 41, "games": [...]}
//   node tools/prod-facts.mjs --previous <sha>    the production commit before <sha> (prod/* tags)
//   node tools/prod-facts.mjs --decide            what verify-production.yml does after a check (env)
//
// The facts come from the commit itself: the service worker's cache name in web/sw.js, and the games
// a player sees (GAMES without the ones whose release flag is off; a flag set to 'test' is off in
// production). --previous reads `git for-each-ref refs/tags/prod/` (newest first) and prints the
// newest prod/* commit that is not <sha>: what an automatic rollback goes back to.
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';

/** The cache name written in a sw.js text; null without one. */
export function swVersion(text) {
  return /^const VERSION = '([^']+)';/m.exec(text)?.[1] ?? null;
}

/** The ids a player sees on the home screen of that checkout, in GAMES order. */
export async function shownGames(root) {
  const { GAMES } = await import(pathToFileURL(join(root, 'web/js/games.js')).href);
  const rel = join(root, 'web/js/release.js');
  if (!existsSync(rel)) return GAMES.map((g) => g.id); // a commit from before the release flags
  const mod = await import(pathToFileURL(rel).href);
  const flags = typeof mod.resolveFlags === 'function' ? mod.resolveFlags(mod.RELEASE, false) : mod.RELEASE;
  return GAMES.filter((g) => mod.released(g.id, flags)).map((g) => g.id);
}

/** How many tiles a player sees on the home screen of that checkout: one per shown game, except a game with
 *  books (Verhalen), which has a tile per book whose flag is on (`booksShown`, as main.js `tilesOf`) and none of
 *  its own. Before #351 every book but the world's was 'test', so the count was the same as the games. */
export async function shownTiles(root) {
  const { GAMES } = await import(pathToFileURL(join(root, 'web/js/games.js')).href);
  const rel = join(root, 'web/js/release.js');
  if (!existsSync(rel)) return GAMES.length;
  const mod = await import(pathToFileURL(rel).href);
  const flags = typeof mod.resolveFlags === 'function' ? mod.resolveFlags(mod.RELEASE, false) : mod.RELEASE;
  return GAMES.filter((g) => mod.released(g.id, flags))
    .reduce((n, g) => n + (typeof g.booksShown === 'function' ? g.booksShown((f) => mod.released(f, flags)).length : 1), 0);
}

/** From prod/* refs, newest first ("<tag> <sha>" lines), the newest commit that is not `current`. */
export function previousProd(lines, current) {
  for (const line of lines) {
    const [tag, sha] = line.trim().split(/\s+/);
    if (tag?.startsWith('prod/') && /^[0-9a-f]{40}$/.test(sha || '') && sha !== current) return sha;
  }
  return null;
}

/**
 * After a check, what verify-production.yml does: { action: 'none' | 'report' | 'rollback', why }.
 * - toolExit 0: bazibo.nl is fine; a failing mirror (mirrorExit) is only reported;
 * - toolExit other than 3 (1 is a Python crash, 2 wrong arguments, empty no result): report only,
 *   never a rollback on a broken tool;
 * - a failed check (exit 3, tools/verify-production.py FAILED) rolls back only when all of these hold: not started by hand without
 *   rollback, not a kill (a rollback would turn the flag on again), no open auto-rollback issue (at
 *   most one until a person looked), production still the commit that was checked (no newer promote
 *   meanwhile), and an earlier production commit exists.
 */
export function decide({ toolExit, mirrorExit = 0, event, byHandRollback, kind, openIssue, prev, prod, prodNow }) {
  if (toolExit === 0 && mirrorExit === 0) return { action: 'none', why: 'production verified' };
  if (toolExit === 0 && Number.isNaN(mirrorExit)) return { action: 'report', why: 'the mirror check gave no exit code' };
  if (toolExit === 0) return { action: 'report', why: `bazibo.nl is fine, the Cloudflare Pages mirror failed (exit ${mirrorExit}): reported, never a rollback of bazibo.nl` };
  if (toolExit !== 3) return { action: 'report', why: `the check itself broke (exit ${toolExit}): no rollback on a broken tool` };
  if (event === 'workflow_dispatch' && byHandRollback !== true) return { action: 'report', why: 'started by hand without rollback: check only' };
  if (kind === 'kill') return { action: 'report', why: 'this was a kill (production with one flag off); rolling it back would turn the flag on again' };
  if (openIssue) return { action: 'report', why: `an automatic rollback is already waiting for a look (#${openIssue})` };
  if (prodNow !== prod) return { action: 'report', why: `production moved on to ${prodNow} meanwhile; that promote gets its own check` };
  if (!prev) return { action: 'report', why: 'there is no earlier production commit (prod/* tag)' };
  return { action: 'rollback', why: `back to the previous production ${prev}` };
}

async function main(argv) {
  const args = argv.slice(2);
  if (args[0] === '--decide') {
    const e = process.env;
    const d = decide({
      // strict: an empty output is no result (Number('') would be 0, a pass)
      toolExit: /^\d+$/.test(e.TOOL_EXIT || '') ? Number(e.TOOL_EXIT) : NaN,
      mirrorExit: /^\d+$/.test(e.MIRROR_EXIT || '') ? Number(e.MIRROR_EXIT) : NaN,
      event: e.EVENT,
      byHandRollback: e.BY_HAND_ROLLBACK === 'true',
      kind: e.KIND,
      openIssue: e.OPEN_ISSUE || '',
      prev: e.PREV || '',
      prod: e.PROD,
      prodNow: e.PROD_NOW,
    });
    console.log(`action=${d.action}`);
    console.log(`why=${d.why.replace(/\n/g, ' ')}`);
    return 0;
  }
  if (args[0] === '--previous') {
    const current = args[1];
    if (!/^[0-9a-f]{40}$/.test(current || '')) {
      console.error('give the full sha of the production commit');
      return 2;
    }
    // the commit of each tag (an annotated tag's own object would never equal a commit sha)
    const out = execFileSync('git', ['for-each-ref', '--sort=-refname', 'refs/tags/prod/', '--format=%(refname:short) %(if)%(*objectname)%(then)%(*objectname)%(else)%(objectname)%(end)'], { encoding: 'utf8' });
    const prev = previousProd(out.split('\n').filter(Boolean), current);
    if (!prev) {
      console.error('no earlier production commit (prod/* tag)');
      return 1;
    }
    console.log(prev);
    return 0;
  }
  const root = resolve(args[0] || '.');
  const version = swVersion(readFileSync(join(root, 'web/sw.js'), 'utf8'));
  const games = await shownGames(root);
  console.log(JSON.stringify({ version, tiles: await shownTiles(root), games }));
  return version ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(await main(process.argv));
