#!/usr/bin/env node
// What production should look like after a promote, for tools/verify-production.py and
// .github/workflows/verify-production.yml (Mark, 7 Dec 2026: "Ik wil altijd de zekerheid hebben dat
// als we iets deployen, het goed komt ... liefst geautomatiseerd").
//
//   node tools/prod-facts.mjs <checkout>          {"version": "...", "tiles": 41, "games": [...]}
//   node tools/prod-facts.mjs --previous <sha>    the production commit before <sha> (prod/* tags)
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

/** From prod/* refs, newest first ("<tag> <sha>" lines), the newest commit that is not `current`. */
export function previousProd(lines, current) {
  for (const line of lines) {
    const [tag, sha] = line.trim().split(/\s+/);
    if (tag?.startsWith('prod/') && /^[0-9a-f]{40}$/.test(sha || '') && sha !== current) return sha;
  }
  return null;
}

async function main(argv) {
  const args = argv.slice(2);
  if (args[0] === '--previous') {
    const current = args[1];
    if (!/^[0-9a-f]{40}$/.test(current || '')) {
      console.error('give the full sha of the production commit');
      return 2;
    }
    const out = execFileSync('git', ['for-each-ref', '--sort=-refname', 'refs/tags/prod/', '--format=%(refname:short) %(objectname)'], { encoding: 'utf8' });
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
  console.log(JSON.stringify({ version, tiles: games.length, games }));
  return version ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exit(await main(process.argv));
