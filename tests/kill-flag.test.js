// The production kill switch (tools/kill-flag.mjs, promote.yml `kill`; docs/how-to/web-release.md):
// one release flag off in what production runs, nothing else, and never a flag on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { killInRelease, readFlags, hideOnPage, onlyKilled, turnsOn, onState, mentioned, FLAG_RE } from '../tools/kill-flag.mjs';
import { execFileSync } from 'node:child_process';
import { RELEASE } from '../web/js/release.js';
import { GAMES } from '../web/js/games.js';

const WEB = new URL('../web/', import.meta.url);
const SOURCE = readFileSync(new URL('js/release.js', WEB), 'utf8');
const IDS = GAMES.map((g) => g.id);
const ROOT = new URL('..', import.meta.url).pathname;
const known = (f) => IDS.includes(f) || (f.includes('-') && mentioned(ROOT, f));

/** Evaluates a release.js text as the browser would (it imports nothing). */
async function evaluate(text) {
  return import(`data:text/javascript,${encodeURIComponent(text)}`);
}

test('readFlags reads release.js as the module has it', () => {
  assert.deepEqual(readFlags(SOURCE), { ...RELEASE });
  assert.equal(readFlags('export const X = 1;'), null);
});

test('every flag and every game can be killed, and nothing else changes', async () => {
  for (const flag of [...Object.keys(RELEASE), ...IDS]) {
    const { text, changed } = killInRelease(SOURCE, flag, known);
    assert.equal(changed, RELEASE[flag] !== false, flag);
    const mod = await evaluate(text);
    assert.equal(mod.released(flag), false, `${flag} is off afterwards`);
    assert.ok(onlyKilled(readFlags(SOURCE), { ...mod.RELEASE }, flag), `${flag}: only that flag changed`);
    assert.ok(Object.isFrozen(mod.RELEASE));
    assert.deepEqual(readFlags(text), { ...mod.RELEASE }, 'the tool reads back what the module says');
    // twice is the same as once
    assert.equal(killInRelease(text, flag, known).changed, false, `${flag}: a second kill changes nothing`);
  }
});

test('a kill never turns a flag on, and refuses what is not a flag', () => {
  const allOff = SOURCE.replace(/:\s*(true|'test')\s*,/g, ': false,');
  for (const flag of Object.keys(RELEASE)) assert.equal(killInRelease(allOff, flag, known).text, allOff);
  // a typo of a part flag must not deploy a no-op: only a flag in RELEASE, a game, or one the code checks
  for (const bad of ['', 'Verf', 'verf; alert(1)', "verf': true, 'x", '../x', 'nope', 'nieuw-spel', 'home-sterren', 'aankleden-prints', 'aankleden-room', 'tekenen-list', '--guard', '--root']) {
    assert.throws(() => killInRelease(SOURCE, bad, known), (e) => e.code === 3, JSON.stringify(bad));
  }
  assert.throws(() => killInRelease('// no flags here\n', 'verf', known), (e) => e.code === 2);
  assert.ok(!FLAG_RE.test('home-'));
  // the command line: a flag that looks like an option is refused, never read as one
  for (const argv of [['--root', '/nonexistent', '--guard'], ['--root', '/nonexistent', '--root'], ['--root', '/nonexistent', '-x'], ['verf', '--root']]) {
    let code = 0;
    try {
      execFileSync('node', ['tools/kill-flag.mjs', ...argv], { cwd: ROOT, stdio: 'pipe' });
    } catch (e) {
      code = e.status;
    }
    assert.equal(code, 3, argv.join(' '));
  }
});

test('release.js written another way still gets exactly one flag off', async () => {
  const forms = [
    'export const RELEASE = Object.freeze({});\nexport const released = (id, f = RELEASE) => f[id] !== false;\n',
    'export const RELEASE = Object.freeze({\n});\nexport const released = (id, f = RELEASE) => f[id] !== false;\n',
    'export const RELEASE = Object.freeze({\n  "verf": true, // costs $5 $& $1\n  \'tekenen-tools\': false\n});\nexport const released = (id, f = RELEASE) => f[id] !== false;\n',
    'export const RELEASE = Object.freeze({ verf: true });\nexport const released = (id, f = RELEASE) => f[id] !== false;\n',
    'export const RELEASE = Object.freeze({\n  verf: true // wait,\n});\nexport const released = (id, f = RELEASE) => f[id] !== false;\n',
  ];
  for (const src of forms) {
    for (const flag of ['verf', 'treintje']) {
      const before = { ...(await evaluate(src)).RELEASE };
      const { text } = killInRelease(src, flag, (f) => IDS.includes(f));
      const mod = await evaluate(text);
      assert.equal(mod.released(flag), false, `${flag} in ${JSON.stringify(src)}`);
      assert.ok(onlyKilled(before, { ...mod.RELEASE }, flag), `${flag}: only that flag, in ${JSON.stringify(text)}`);
      assert.deepEqual(readFlags(text), { ...mod.RELEASE });
    }
  }
});

test("a flag set to 'test' (on in test builds only) is killed like a true one: false, and nothing else changes", async () => {
  const src = "export const RELEASE = Object.freeze({\n  verf: true,\n  'winkel-dollar': 'test', // money\n  'afval-meer': \"test\",\n  'tekenen-tools': false,\n});\nexport const released = (id, f = RELEASE) => f[id] === true || f[id] === undefined;\n";
  assert.deepEqual(readFlags(src), { verf: true, 'winkel-dollar': 'test', 'afval-meer': 'test', 'tekenen-tools': false });
  for (const flag of ['winkel-dollar', 'afval-meer']) {
    const before = { ...(await evaluate(src)).RELEASE };
    const { text, changed } = killInRelease(src, flag, () => false);
    assert.equal(changed, true, flag);
    const mod = await evaluate(text);
    assert.equal(mod.RELEASE[flag], false, `${flag} is false afterwards, not 'test'`);
    assert.ok(onlyKilled(before, { ...mod.RELEASE }, flag), `${flag}: only that flag changed: ${text}`);
    assert.deepEqual(readFlags(text), { ...mod.RELEASE });
    assert.equal(killInRelease(text, flag, () => false).changed, false, 'a second kill changes nothing');
  }
  // a new flag added after a last line without a comma, whose key or comment holds such a word
  for (const tail of ["  'winkel-dollar': 'test' // 'test', false, on acceptance only\n", "  'afval-meer': \"test\"\n", "  'tuintje-merel': true // true, false\n"]) {
    const s2 = `export const RELEASE = Object.freeze({\n  verf: true,\n${tail}});\nexport const released = (id, f = RELEASE) => f[id] === true || f[id] === undefined;\n`;
    const before = { ...(await evaluate(s2)).RELEASE };
    const { text } = killInRelease(s2, 'treintje', (f) => f === 'treintje');
    const mod = await evaluate(text); // a syntax error would throw here
    assert.equal(mod.RELEASE.treintje, false, text);
    assert.ok(onlyKilled(before, { ...mod.RELEASE }, 'treintje'), text);
  }
  // the real release.js: every 'test' flag in it can be killed
  for (const flag of Object.keys(RELEASE).filter((k) => RELEASE[k] === 'test')) {
    const { text, changed } = killInRelease(SOURCE, flag, known);
    assert.equal(changed, true, flag);
    assert.equal((await evaluate(text)).RELEASE[flag], false, flag);
  }
});

test('onlyKilled catches any other change', () => {
  const before = { a: true, b: false };
  assert.ok(onlyKilled(before, { a: false, b: false }, 'a'));
  assert.ok(onlyKilled(before, { a: true, b: false, c: false }, 'c'));
  assert.ok(!onlyKilled(before, { a: false, b: true }, 'a'), 'another flag turned on');
  assert.ok(!onlyKilled(before, { a: false }, 'a'), 'a flag removed');
  assert.ok(!onlyKilled(before, { a: true, b: false, c: false, d: false }, 'c'), 'another flag added');
  assert.ok(!onlyKilled(before, { a: true, b: false }, 'a'), 'not off');
});

test('a killed game ships hidden on Plannen and Roadmap', () => {
  const li = '<li data-release="verf"><strong>Verf</strong></li><li data-release="verfje">x</li>';
  assert.equal(hideOnPage(li, 'verf'), '<li data-release="verf" hidden><strong>Verf</strong></li><li data-release="verfje">x</li>');
  assert.equal(hideOnPage(hideOnPage(li, 'verf'), 'verf'), hideOnPage(li, 'verf'), 'once');
  // a part of a line behind its own flag (the Boekenplank's free sentences): hidden, and what it said before shown again
  const part = '<li data-release="verhalen"><strong>V</strong>: x. <span data-release-off="boekenplank-gratis" hidden>Twee.</span><span data-release="boekenplank-gratis">Alle.</span></li>';
  assert.equal(hideOnPage(part, 'boekenplank-gratis'), '<li data-release="verhalen"><strong>V</strong>: x. <span data-release-off="boekenplank-gratis">Twee.</span><span data-release="boekenplank-gratis" hidden>Alle.</span></li>');
  assert.equal(hideOnPage(hideOnPage(part, 'boekenplank-gratis'), 'boekenplank-gratis'), hideOnPage(part, 'boekenplank-gratis'), 'once');
  for (const page of ['nl/plannen/index.html', 'en/roadmap/index.html']) {
    const html = readFileSync(new URL(page, WEB), 'utf8');
    for (const id of IDS.filter((g) => html.includes(`data-release="${g}"`))) assert.match(hideOnPage(html, id), new RegExp(`<li[^>]*data-release="${id}"[^>]*\\shidden>`));
    for (const id of IDS.filter((g) => !html.includes(`data-release="${g}"`))) assert.equal(hideOnPage(html, id), html, `${id} has no line: the page stays as it is`);
    // a part with its own line (German, taal-de) is hidden by its kill too
    for (const id of Object.keys(RELEASE).filter((k) => k.includes('-') && html.includes(`data-release="${k}"`))) assert.match(hideOnPage(html, id), new RegExp(`<(?:li|span)[^>]*data-release="${id}"[^>]*\\shidden>`), id);
  }
});

test('the guard: which killed flags a commit to promote would turn on again', () => {
  const root = mkdtempSync(join(tmpdir(), 'bz-guard-'));
  try {
    mkdirSync(join(root, 'web/js'), { recursive: true });
    mkdirSync(join(root, 'web/games/verf'), { recursive: true });
    writeFileSync(join(root, 'web/games/verf/meta.js'), 'export const meta = {};');
    writeFileSync(join(root, 'web/js/main.js'), "if (isOn('home-sterren')) go();");
    writeFileSync(join(root, 'web/js/release.js'), "export const RELEASE = Object.freeze({\n  'tekenen-tools': false,\n  'aankleden-print': true,\n  'winkel-dollar': 'test',\n});\n");
    assert.equal(turnsOn(root, 'verf'), true, 'a game that is there and not off');
    assert.equal(turnsOn(root, 'home-sterren'), true, 'a part its code checks and no flag holds back');
    assert.equal(turnsOn(root, 'tekenen-tools'), false, 'off there');
    assert.equal(turnsOn(root, 'winkel-dollar'), false, "'test' is off in production: a promote may take it while a kill holds");
    assert.equal(turnsOn(root, 'aankleden-print'), true, 'on there');
    assert.equal(turnsOn(root, 'ruimte'), false, 'a game that is not there');
    assert.equal(turnsOn(root, 'ruimte-raket'), true, 'a part flag that commit does not hold may be on there without one: ask for reenable');
    assert.deepEqual(['verf', 'aankleden-print', 'ruimte-raket', 'tekenen-tools', 'ruimte'].map((f) => onState(root, f)), ['on', 'on', 'maybe', 'off', 'off']);
    // the command line promote.yml reads: one "<flag> <on|maybe>" line per flag that comes back, exit 5
    let out = '';
    let code = 0;
    try {
      execFileSync('node', ['tools/kill-flag.mjs', '--guard', root, 'verf', 'tekenen-tools', 'ruimte-raket'], { cwd: ROOT, stdio: 'pipe' });
    } catch (e) {
      code = e.status;
      out = String(e.stdout);
    }
    assert.deepEqual([code, out], [5, 'verf on\nruimte-raket maybe\n']);
    assert.equal(execFileSync('node', ['tools/kill-flag.mjs', '--guard', root, 'tekenen-tools', 'ruimte'], { cwd: ROOT }).toString(), '', 'none back: exit 0');
    for (const args of [['--guard', join(root, 'nope'), 'verf'], ['--guard', root, 'Bad']]) {
      let c = 0;
      try {
        execFileSync('node', ['tools/kill-flag.mjs', ...args], { cwd: ROOT, stdio: 'pipe' });
      } catch (e) {
        c = e.status;
      }
      assert.equal(c, 1, `an error is neither 0 nor 5, so promote fails closed: ${args.join(' ')}`);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('main.js draws every tile through tileArt(), so any game can be killed without breaking the start', () => {
  const main = readFileSync(new URL('js/main.js', WEB), 'utf8');
  assert.doesNotMatch(main, /\$\(['`"]#tile-(?!groups['`"])[a-z0-9]+[ .'`"]/, 'a tile looked up directly: a killed game has none');
  assert.doesNotMatch(main, /getElementById\(['`"]tile-/);
  assert.doesNotMatch(main, /querySelector(All)?\(['`"][^'`"]*#tile-(?!groups)/, 'a tile looked up directly');
  // a game with books (Verhalen) has no tile of its own: each book's picture goes in as the book's tile is built
  for (const id of IDS.filter((x) => !GAMES.find((g) => g.id === x)?.shelves)) assert.match(main, new RegExp(`tileArt\\('${id}'(, '[a-z]+')?\\)`), `${id}: its tile drawn through tileArt()`);
  assert.match(main, /if \(book\) art\.innerHTML = TILE_ART\[`\$\{game\.id\}-\$\{book\.id\}`\]/);
  // and a killed game is never opened from another game (Aankleden's "Naar Tekenen")
  assert.match(main, /openGame: \(id\) => SHOWN\.some/);
});
