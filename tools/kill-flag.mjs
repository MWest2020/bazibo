#!/usr/bin/env node
// The production kill switch (promote.yml, input `kill`; docs/how-to/web-release.md#kill-a-flag):
// switch ONE release flag off in a checkout of what production runs, and nothing else. Mark, 6 Dec
// 2026, after a buggy feature needed two hours of CI before it could be switched off: "voortaan een
// rollback kunnen uitvoeren is essentieel."
//
//   node tools/kill-flag.mjs <flag> [--root <checkout>]   (default root: this repository)
//
// Writes `'<flag>': false` into <root>/web/js/release.js (the line changed in place, or one added) and,
// for a game, `hidden` on its line on Plannen / Roadmap (data-release). Kill only: it never writes
// true, refuses a name that is no flag or game of that checkout, and checks afterwards that the only
// flag that changed is this one and that it is now off. Then run `npm run stamp` in that checkout.
// Exit 0 with "changed" or "already off"; 2 when the checkout has no release flags (a commit from
// before 4 Dec 2026: roll back instead); 3 on a name it refuses; 4 when the check afterwards fails.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const FLAG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const PAGES = ['web/nl/plannen/index.html', 'web/en/roadmap/index.html'];
const BLOCK_RE = /export const RELEASE = Object\.freeze\(\{\n([\s\S]*?)\n\}\);/;

/** The flags written in release.js's RELEASE block, as { name: true | false }; null without a block. */
export function readFlags(text) {
  const m = BLOCK_RE.exec(text);
  if (!m) return null;
  const out = {};
  for (const line of m[1].split('\n')) {
    const f = /^\s*'?([a-z0-9-]+)'?\s*:\s*(true|false)\s*,/.exec(line);
    if (f) out[f[1]] = f[2] === 'true';
  }
  return out;
}

/**
 * release.js with `flag` off. `games`: the game ids of that checkout (a flag must be one of them, a
 * part of one, or a flag already in RELEASE). Returns { text, changed } or throws with `code`.
 */
export function killInRelease(text, flag, games, note = 'switched off in production (promote.yml kill)') {
  const fail = (code, msg) => Object.assign(new Error(msg), { code });
  if (typeof flag !== 'string' || !FLAG_RE.test(flag)) throw fail(3, `not a flag name: ${JSON.stringify(flag)}`);
  const flags = readFlags(text);
  if (!flags) throw fail(2, 'this checkout has no release flags (web/js/release.js with a RELEASE block): a kill cannot work here, roll back instead');
  const ids = new Set(games);
  if (!(flag in flags) && !ids.has(flag) && !ids.has(flag.split('-')[0]) && !flag.startsWith('home-')) {
    throw fail(3, `${flag} is no flag or game here; known flags: ${Object.keys(flags).join(', ') || '(none)'}`);
  }
  if (flags[flag] === false) return { text, changed: false };
  const m = BLOCK_RE.exec(text);
  const lines = m[1].split('\n');
  const at = lines.findIndex((l) => new RegExp(`^\\s*'?${flag}'?\\s*:\\s*true\\s*,`).test(l));
  if (at >= 0) lines[at] = lines[at].replace(/:\s*true\s*,/, ': false,').replace(/\s*\/\/.*$/, '') + ` // ${note}`;
  else lines.push(`  ${flag.includes('-') ? `'${flag}'` : flag}: false, // ${note}`);
  return { text: text.slice(0, m.index) + m[0].replace(m[1], lines.join('\n')) + text.slice(m.index + m[0].length), changed: true };
}

/** A parents' page with `hidden` on the game's data-release line (if it has one and it is not hidden yet). */
export function hideOnPage(html, id) {
  return html.replace(new RegExp(`<li([^>]*)\\sdata-release="${id}"([^>]*)>`, 'g'), (tag, a, b) => (/\shidden[\s>]/.test(tag) ? tag : `<li${a} data-release="${id}"${b} hidden>`));
}

/** The check afterwards: only `flag` changed, it is off now, nothing was turned on or removed. */
export function onlyKilled(before, after, flag) {
  if (!before || !after || after[flag] !== false) return false;
  for (const [k, v] of Object.entries(before)) if (k !== flag && after[k] !== v) return false;
  for (const k of Object.keys(after)) if (k !== flag && !(k in before)) return false;
  return true;
}

/** The flags the kill commits on production switched off, from their subjects ("kill: <flag> off ..."). */
export function killedBy(subjects) {
  const out = new Set();
  for (const s of subjects) {
    const m = /^kill: ([a-z0-9-]+) off\b/.exec(s);
    if (m && FLAG_RE.test(m[1])) out.add(m[1]);
  }
  return [...out];
}

/** Whether a checkout turns `flag` on: not off in its RELEASE, and the thing exists there (a game's
 *  folder, or the flag's name in its code, where isOn() checks it). */
export function turnsOn(root, flag) {
  const file = join(root, 'web/js/release.js');
  const flags = existsSync(file) ? readFlags(readFileSync(file, 'utf8')) || {} : {};
  if (flags[flag] === false) return false;
  if (flags[flag] === true) return true;
  if (!flag.includes('-')) return existsSync(join(root, 'web/games', flag, 'meta.js'));
  const quoted = [`'${flag}'`, `"${flag}"`];
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).some((e) => (e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.js') && quoted.some((q) => readFileSync(join(dir, e.name), 'utf8').includes(q))));
  return walk(join(root, 'web'));
}

async function main(argv) {
  const args = argv.slice(2);
  if (args[0] === '--guard') {
    // promote.yml before a normal promote: `--guard <checkout of the commit to promote> <flag>...`
    const [, root, ...flags] = args;
    const on = flags.filter((f) => FLAG_RE.test(f) && turnsOn(resolve(root), f));
    for (const f of on) console.log(f);
    return on.length ? 5 : 0;
  }
  const ri = args.indexOf('--root');
  const root = resolve(ri >= 0 ? args.splice(ri, 2)[1] : new URL('..', import.meta.url).pathname);
  const flag = args[0];
  const file = join(root, 'web/js/release.js');
  if (!existsSync(file)) {
    console.error('::error::this checkout has no web/js/release.js: a kill cannot work here, roll back instead');
    return 2;
  }
  const { GAMES } = await import(pathToFileURL(join(root, 'web/js/games.js')).href);
  const before = readFileSync(file, 'utf8');
  let out;
  try {
    out = killInRelease(before, flag, GAMES.map((g) => g.id));
  } catch (e) {
    console.error(`::error::${e.message}`);
    return e.code || 1;
  }
  if (!out.changed) {
    console.log(`${flag} is already off in this checkout: nothing to do`);
    return 0;
  }
  writeFileSync(file, out.text);
  // the module itself, as the browser reads it: only this flag changed, and it is off
  const now = await import(`${pathToFileURL(file).href}?k=${Date.now()}`);
  const was = readFlags(before);
  const after = Object.fromEntries(Object.entries(now.RELEASE));
  if (!onlyKilled(was, after, flag) || now.released(flag) !== false) {
    writeFileSync(file, before);
    console.error(`::error::the check afterwards failed: before ${JSON.stringify(was)}, after ${JSON.stringify(after)}`);
    return 4;
  }
  if (!flag.includes('-')) {
    for (const page of PAGES) {
      const path = join(root, page);
      if (existsSync(path)) writeFileSync(path, hideOnPage(readFileSync(path, 'utf8'), flag));
    }
  }
  console.log(`changed: ${flag} is off in ${file}`);
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) process.exit(await main(process.argv));
