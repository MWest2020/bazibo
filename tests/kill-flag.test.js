// The production kill switch (tools/kill-flag.mjs, promote.yml `kill`; docs/how-to/web-release.md):
// one release flag off in what production runs, nothing else, and never a flag on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { killInRelease, readFlags, hideOnPage, onlyKilled, killedBy, turnsOn, FLAG_RE } from '../tools/kill-flag.mjs';
import { RELEASE } from '../web/js/release.js';
import { GAMES } from '../web/js/games.js';

const WEB = new URL('../web/', import.meta.url);
const SOURCE = readFileSync(new URL('js/release.js', WEB), 'utf8');
const IDS = GAMES.map((g) => g.id);

/** Evaluates a release.js text as the browser would (it imports nothing). */
async function evaluate(text) {
  return import(`data:text/javascript,${encodeURIComponent(text)}`);
}

test('readFlags reads release.js as the module has it', () => {
  assert.deepEqual(readFlags(SOURCE), { ...RELEASE });
  assert.equal(readFlags('export const X = 1;'), null);
});

test('every flag and every game can be killed, and nothing else changes', async () => {
  for (const flag of [...Object.keys(RELEASE), ...IDS, 'home-iets-nieuws', `${IDS[0]}-deel`]) {
    const { text, changed } = killInRelease(SOURCE, flag, IDS);
    assert.equal(changed, RELEASE[flag] !== false, flag);
    const mod = await evaluate(text);
    assert.equal(mod.released(flag), false, `${flag} is off afterwards`);
    assert.ok(onlyKilled(readFlags(SOURCE), { ...mod.RELEASE }, flag), `${flag}: only that flag changed`);
    assert.ok(Object.isFrozen(mod.RELEASE));
    assert.deepEqual(readFlags(text), { ...mod.RELEASE }, 'the tool reads back what the module says');
    // twice is the same as once
    assert.equal(killInRelease(text, flag, IDS).changed, false, `${flag}: a second kill changes nothing`);
  }
});

test('a kill never turns a flag on, and refuses what is not a flag', () => {
  const allOff = SOURCE.replace(/:\s*true\s*,/g, ': false,');
  for (const flag of Object.keys(RELEASE)) assert.equal(killInRelease(allOff, flag, IDS).text, allOff);
  for (const bad of ['', 'Verf', 'verf; alert(1)', "verf': true, 'x", '../x', 'nope', 'nieuw-spel']) {
    assert.throws(() => killInRelease(SOURCE, bad, IDS), (e) => e.code === 3, JSON.stringify(bad));
  }
  assert.throws(() => killInRelease('// no flags here\n', 'verf', IDS), (e) => e.code === 2);
  assert.ok(!FLAG_RE.test('home-'));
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
  for (const page of ['nl/plannen/index.html', 'en/roadmap/index.html']) {
    const html = readFileSync(new URL(page, WEB), 'utf8');
    for (const id of Object.keys(RELEASE).filter((k) => !k.includes('-'))) assert.match(hideOnPage(html, id), new RegExp(`<li[^>]*data-release="${id}"[^>]*\\shidden>`));
  }
});

test('the guard: which killed flags a commit to promote would turn on again', () => {
  assert.deepEqual(killedBy(['kill: verf off in production (promote run 1)', 'Something else', 'kill: home-favorieten off in production', 'kill: verf off again']), ['verf', 'home-favorieten']);
  assert.deepEqual(killedBy(['kill: Bad off', 'kill: ; rm off']), []);
  const root = mkdtempSync(join(tmpdir(), 'bz-guard-'));
  try {
    mkdirSync(join(root, 'web/js'), { recursive: true });
    mkdirSync(join(root, 'web/games/verf'), { recursive: true });
    writeFileSync(join(root, 'web/games/verf/meta.js'), 'export const meta = {};');
    writeFileSync(join(root, 'web/js/main.js'), "if (isOn('home-favorieten')) go();");
    writeFileSync(join(root, 'web/js/release.js'), "export const RELEASE = Object.freeze({\n  'tekenen-tools': false,\n  'aankleden-print': true,\n});\n");
    assert.equal(turnsOn(root, 'verf'), true, 'a game that is there and not off');
    assert.equal(turnsOn(root, 'home-favorieten'), true, 'a part its code checks and no flag holds back');
    assert.equal(turnsOn(root, 'tekenen-tools'), false, 'off there');
    assert.equal(turnsOn(root, 'aankleden-print'), true, 'on there');
    assert.equal(turnsOn(root, 'ruimte'), false, 'a game that is not there');
    assert.equal(turnsOn(root, 'ruimte-raket'), false, 'a part that is not there');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('main.js draws every tile through tileArt(), so any game can be killed without breaking the start', () => {
  const main = readFileSync(new URL('js/main.js', WEB), 'utf8');
  assert.doesNotMatch(main, /\$\(['`"]#tile-(?!groups['`"])[a-z0-9]+[ .'`"]/, 'a tile looked up directly: a killed game has none');
  assert.doesNotMatch(main, /getElementById\(['`"]tile-/);
  for (const id of IDS) {
    if (!main.includes(`tileArt('${id}'`)) continue;
    assert.match(main, new RegExp(`tileArt\\('${id}'(, '[a-z]+')?\\)`), id);
  }
});
