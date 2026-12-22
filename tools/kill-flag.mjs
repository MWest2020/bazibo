#!/usr/bin/env node
// The production kill switch (promote.yml, input `kill`; docs/how-to/web-release.md#kill-a-flag):
// switch ONE release flag off in a checkout of what production runs, and nothing else. Mark, 6 Dec
// 2026, after a buggy feature needed two hours of CI before it could be switched off: "voortaan een
// rollback kunnen uitvoeren is essentieel."
//
//   node tools/kill-flag.mjs --root <checkout> <flag>      switch it off (default root: this repo)
//   node tools/kill-flag.mjs --guard <checkout> <flag>...  print the flags that checkout would turn on
//
// Kill: writes `<flag>: false` into <root>/web/js/release.js (over true or 'test'; the line changed in place, or one
// added) and, for a game, `hidden` on its line on Plannen / Roadmap (data-release). Kill only: it
// never writes true, refuses a name that is no flag, game or flag checked in the code of that
// checkout (a typo must not deploy a no-op), and checks afterwards with the module itself that the
// only flag that changed is this one and that it is now off. Then run `npm run stamp` there.
// Exit 0 with "changed: ..." or "already off"; 2 when the checkout has no release flags (a commit
// from before 4 Dec 2026: roll back instead); 3 on a name it refuses; 4 when the check afterwards
// fails. Guard: exit 0 when none comes back on, 5 when some do (printed), anything else is an error.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const FLAG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const PAGES = ['web/nl/plannen/index.html', 'web/en/roadmap/index.html'];
const OPEN = 'export const RELEASE = Object.freeze({';
// a flag line: `name: true|false|'test',` with an optional comment ('test': on in test builds only)
const LINE_RE = /^\s*(['"]?)([a-z0-9-]+)\1\s*:\s*(true|false|'test'|"test")\s*,?\s*(\/\/.*)?$/;
const value = (raw) => (raw === 'true' ? true : raw === 'false' ? false : 'test');

/** The RELEASE block of release.js: where its body starts and ends; null without one. */
function block(text) {
  const start = text.indexOf(OPEN);
  if (start < 0) return null;
  const from = start + OPEN.length;
  const to = text.indexOf('});', from);
  if (to < 0) return null;
  return { from, to, body: text.slice(from, to) };
}

/** The flags written in release.js's RELEASE block, as { name: true | false | 'test' }; null without a block. */
export function readFlags(text) {
  const b = block(text);
  if (!b) return null;
  const out = {};
  for (const line of b.body.split('\n')) {
    const f = LINE_RE.exec(line);
    if (f) out[f[2]] = value(f[3]);
  }
  return out;
}

/** Whether the code of a checkout checks this flag: `isOn('flag')` (or released('flag', ...)) in a .js file under web/. */
export function mentioned(root, flag) {
  const call = new RegExp(`\\b(isOn|released)\\(\\s*['"]${flag}['"]`);
  const walk = (dir) =>
    readdirSync(dir, { withFileTypes: true }).some((e) => (e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.js') && call.test(readFileSync(join(dir, e.name), 'utf8'))));
  return existsSync(join(root, 'web')) && walk(join(root, 'web'));
}

/**
 * release.js with `flag` off. `known(flag)`: whether that checkout has such a thing (a game, or a
 * flag its code checks); a flag already in RELEASE always counts. Returns { text, changed } or
 * throws with `code`.
 */
export function killInRelease(text, flag, known = () => false, note = 'switched off in production (promote.yml kill)') {
  const fail = (code, msg) => Object.assign(new Error(msg), { code });
  if (typeof flag !== 'string' || !FLAG_RE.test(flag)) throw fail(3, `not a flag name: ${JSON.stringify(flag)}`);
  const flags = readFlags(text);
  if (!flags) throw fail(2, 'this checkout has no release flags (web/js/release.js with a RELEASE block): a kill cannot work here, roll back instead');
  if (!(flag in flags) && !known(flag)) throw fail(3, `${flag} is no flag or game here (a typo?); flags: ${Object.keys(flags).join(', ') || '(none)'}`);
  if (flags[flag] === false) return { text, changed: false };
  const b = block(text);
  const lines = b.body.split('\n');
  const at = lines.findIndex((l) => LINE_RE.exec(l)?.[2] === flag);
  const key = flag.includes('-') ? `'${flag}'` : flag;
  let body;
  if (at >= 0) {
    lines[at] = `${/^\s*/.exec(lines[at])[0]}${key}: false, // ${note}`;
    body = lines.join('\n');
  } else {
    const last = lines.reduce((n, l, i) => (LINE_RE.test(l) ? i : n), -1);
    const line = `  ${key}: false, // ${note}`;
    if (last >= 0) {
      // the comma goes right after the value (never into a key or a comment that holds such a word)
      if (!/:\s*(true|false|'test'|"test")\s*,/.test(lines[last])) lines[last] = lines[last].replace(/(:\s*(?:true|false|'test'|"test"))/, '$1,');
      lines.splice(last + 1, 0, line);
      body = lines.join('\n');
    } else body = `\n${line}\n`; // an empty block
  }
  // a line comment must never reach the closing `});` (a block written on one line)
  if (!body.startsWith('\n')) body = `\n${body}`;
  if (!body.endsWith('\n')) body = `${body}\n`;
  return { text: text.slice(0, b.from) + body + text.slice(b.to), changed: true };
}

/** A parents' page with `hidden` on the game's data-release line (if it has one and it is not hidden yet), and on a
 *  part of a line that waits for the flag (a span: the Boekenplank's free sentences, 'boekenplank-gratis'), whose
 *  data-release-off twin, what the line says while the flag is off, is shown instead. */
export function hideOnPage(html, id) {
  return html
    .replace(new RegExp(`<(li|span)([^>]*)\\sdata-release="${id}"([^>]*)>`, 'g'), (tag, el, a, b) => (/\shidden[\s>]/.test(tag) ? tag : `<${el}${a} data-release="${id}"${b} hidden>`))
    .replace(new RegExp(`<span data-release-off="${id}" hidden>`, 'g'), `<span data-release-off="${id}">`);
}

/** The check afterwards: only `flag` changed, it is off now, nothing was turned on or removed. */
export function onlyKilled(before, after, flag) {
  if (!before || !after || after[flag] !== false) return false;
  for (const [k, v] of Object.entries(before)) if (k !== flag && after[k] !== v) return false;
  for (const k of Object.keys(after)) if (k !== flag && !(k in before)) return false;
  return true;
}

/**
 * Whether a checkout (a commit about to be promoted) may turn `flag` on: not off in its RELEASE, and
 * the thing may be there. A game without its folder is not there. A part flag its RELEASE does not
 * hold may still be on there (a part that went live before it had a flag, like a home-screen part on
 * 4 Dec 2026), so that counts as on: promote then asks for `reenable`.
 */
export function turnsOn(root, flag) {
  return onState(root, flag) !== 'off';
}

/** 'on' (its RELEASE says true, or a game that is there without a flag), 'maybe' (a part flag that
 *  commit does not hold), or 'off' (false, or 'test': on in the test builds only, never in
 *  production). Only 'on' takes a kill's tag away after a promote with reenable. */
export function onState(root, flag) {
  const file = join(root, 'web/js/release.js');
  const flags = existsSync(file) ? readFlags(readFileSync(file, 'utf8')) || {} : {};
  if (flags[flag] === false || flags[flag] === 'test') return 'off';
  if (flags[flag] === true) return 'on';
  if (!flag.includes('-')) return existsSync(join(root, 'web/games', flag, 'meta.js')) ? 'on' : 'off';
  return 'maybe';
}

async function main(argv) {
  const args = argv.slice(2);
  if (args[0] === '--guard') {
    const [, root, ...flags] = args;
    if (!root || !existsSync(root)) {
      console.error(`::error::no checkout at ${root}`);
      return 1;
    }
    const bad = flags.filter((f) => !FLAG_RE.test(f));
    if (bad.length) {
      console.error(`::error::not flag names: ${bad.join(' ')}`);
      return 1;
    }
    // one line per flag that comes back: "<flag> on" or "<flag> maybe"
    const back = flags.map((f) => [f, onState(resolve(root), f)]).filter(([, st]) => st !== 'off');
    for (const [f, st] of back) console.log(`${f} ${st}`);
    return back.length ? 5 : 0;
  }
  const ri = args.indexOf('--root');
  if (ri >= 0 && (!args[ri + 1] || args[ri + 1].startsWith('-'))) {
    console.error('::error::--root needs a checkout');
    return 3;
  }
  const root = resolve(ri >= 0 ? args.splice(ri, 2)[1] : new URL('..', import.meta.url).pathname);
  if (args.length !== 1 || args[0].startsWith('-')) {
    console.error(`::error::give one flag name: node tools/kill-flag.mjs --root <checkout> <flag> (got ${JSON.stringify(args)})`);
    return 3;
  }
  const flag = args[0];
  const file = join(root, 'web/js/release.js');
  if (!existsSync(file)) {
    console.error('::error::this checkout has no web/js/release.js: a kill cannot work here, roll back instead');
    return 2;
  }
  const { GAMES } = await import(pathToFileURL(join(root, 'web/js/games.js')).href);
  const games = new Set(GAMES.map((g) => g.id));
  const known = (f) => games.has(f) || (f.includes('-') && mentioned(root, f));
  const before = readFileSync(file, 'utf8');
  let out;
  try {
    out = killInRelease(before, flag, known);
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
  let was;
  let after;
  let off = false;
  try {
    was = { ...(await import(`data:text/javascript,${encodeURIComponent(before)}`)).RELEASE };
    const now = await import(`${pathToFileURL(file).href}?k=${Date.now()}`);
    after = { ...now.RELEASE };
    off = now.released(flag) === false;
  } catch (e) {
    after = String(e);
  }
  if (!off || !onlyKilled(was, after, flag)) {
    writeFileSync(file, before);
    console.error(`::error::the check afterwards failed (release.js left as it was): before ${JSON.stringify(was)}, after ${JSON.stringify(after)}`);
    return 4;
  }
  // its line on Plannen / Roadmap ships hidden: a game's, or a part's that has one (taal-de); a page
  // without a line for the flag is left untouched
  for (const page of PAGES) {
    const path = join(root, page);
    if (!existsSync(path)) continue;
    const html = readFileSync(path, 'utf8');
    const hidden = hideOnPage(html, flag);
    if (hidden !== html) writeFileSync(path, hidden);
  }
  console.log(`changed: ${flag} is off in ${file}`);
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) process.exit(await main(process.argv));
