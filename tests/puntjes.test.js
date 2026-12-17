// Verbind de puntjes (id `puntjes`): the rules (the dots spread over an outline, what they are called, where their
// names sit, what a tap does, stars, the light bulb), the pictures, the strings in every language, the wiring in the
// shell, the colouring through Kleurplaten's colour-in, and the calm rules (no clock, no red, no voice).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as R from '../web/games/puntjes/rules.js';
import { SHAPES, SHAPE_IDS, SETS, SET_IDS, PICS_PER_SET, ALL_IDS, pictureFor } from '../web/games/puntjes/pictures.js';
import { meta } from '../web/games/puntjes/meta.js';
import { tileSvg, setSvg, howSvg, finishedSvg } from '../web/games/puntjes/art.js';
import { allStrings } from '../web/js/i18n.js';
import { backAction } from '../web/js/back.js';
import { PLAY_LINES } from '../web/js/voorlezen.js';
import { RELEASE } from '../web/js/release.js';
import { GAMES } from '../web/js/games.js';
import { GAME_AGES } from '../web/js/ages.js';
import { sanitizePayload } from '../web/js/transfer.js';
import '../web/games/puntjes/strings.js';
import '../web/games/kleuren/strings.js';

const read = (f) => readFileSync(new URL(`../web/games/puntjes/${f}`, import.meta.url), 'utf8');
const readWeb = (f) => readFileSync(new URL(`../web/${f}`, import.meta.url), 'utf8');

test('names: 1, 2, 3 …; A to Z; counting on in jumps', () => {
  assert.deepEqual([0, 1, 9].map((i) => R.labelOf('num', i)), ['1', '2', '10']);
  assert.deepEqual([0, 1, 25].map((i) => R.labelOf('abc', i)), ['A', 'B', 'Z']);
  assert.deepEqual([0, 1, 2].map((i) => R.labelOf('skip', i, 5)), ['5', '10', '15']);
  assert.equal(R.LETTERS.length, 26);
});

test('the dots: every corner, the rest spread where the dots are furthest apart, in order', () => {
  const sq = [[0, 0], [100, 0], [100, 50], [0, 50]];
  assert.deepEqual(R.dotsFor(sq, 4), sq);
  const d = R.dotsFor(sq, 6);
  assert.equal(d.length, 6);
  assert.deepEqual(d, [[0, 0], [50, 0], [100, 0], [100, 50], [50, 50], [0, 50]], 'the long sides first');
  assert.throws(() => R.dotsFor(sq, 3), /corners/);
});

test('a tap: the next dot joins; another one rings the next dot (counted once); a joined dot does nothing; the last closes', () => {
  let p = R.newPlay(3);
  let r = R.tapDot(p, 1);
  assert.equal(r.kind, 'hint');
  assert.equal(r.play.ring, 0);
  assert.equal(r.play.misses, 1);
  r = R.tapDot(r.play, 2);
  assert.equal(r.kind, 'hint');
  assert.equal(r.play.misses, 1, 'the same dot waited for: one miss');
  r = R.tapDot(r.play, 0);
  assert.equal(r.kind, 'join');
  assert.equal(r.play.ring, -1, 'the ring goes once it is joined');
  assert.equal(R.tapDot(r.play, 0).kind, 'none', 'a joined dot');
  r = R.tapDot(r.play, 1);
  r = R.tapDot(r.play, 2);
  assert.equal(r.kind, 'done');
  assert.ok(r.play.done);
  assert.equal(R.tapDot(r.play, 2).kind, 'none');
  assert.equal(R.tapDot(R.newPlay(3), 7).kind, 'none');
  p = R.askHelp(R.newPlay(3));
  assert.equal(p.ring, 0);
  assert.equal(p.help, 1);
  assert.equal(R.askHelp(p).help, 1, 'asking again for the same dot counts once');
});

test('stars count the taps on another dot and the light bulb, never time', () => {
  assert.equal(R.starsFor(0, 0), 3);
  assert.equal(R.starsFor(1, 0), 3);
  assert.equal(R.starsFor(0, 1), 2);
  assert.equal(R.starsFor(2, 1), 2);
  assert.equal(R.starsFor(4, 0), 1);
  assert.ok(R.starsFor(99, 99) >= 1, 'never 0');
});

test('the nearest dot within reach, and the next picture in the menu', () => {
  const dots = [[10, 10], [40, 10]];
  assert.equal(R.nearestDot(dots, 12, 14), 0);
  assert.equal(R.nearestDot(dots, 30, 12), 1);
  assert.equal(R.nearestDot(dots, 100, 100), -1);
  assert.equal(R.nextId('s10-3', SET_IDS, PICS_PER_SET), 's10-4');
  assert.equal(R.nextId('s10-6', SET_IDS, PICS_PER_SET), 's20-1');
  assert.equal(R.nextId(`skip-${PICS_PER_SET}`, SET_IDS, PICS_PER_SET), null);
});

test('the sets: 1 tot 10 for 3-5 never more than ten dots, Tot 20 / Tot 30 within their numbers, A tot Z at most 26, jumps', () => {
  for (const set of SET_IDS) assert.equal(SETS[set].pics.length, PICS_PER_SET, set);
  for (const [, n] of SETS.s10.pics) assert.ok(n <= 10);
  for (const [, n] of SETS.s20.pics) assert.ok(n > 10 && n <= 20);
  for (const [, n] of SETS.s30.pics) assert.ok(n > 20 && n <= 30);
  for (const [, n] of SETS.abc.pics) assert.ok(n <= 26);
  for (const [, , step] of SETS.skip.pics) assert.ok(step >= 2);
  assert.equal(pictureFor('s10-1').shape, 'vlieger');
  assert.equal(pictureFor('nope-1'), null);
  assert.equal(pictureFor('s10-9'), null);
  assert.equal(ALL_IDS.length, SET_IDS.length * PICS_PER_SET);
});

test('meta: in Leren, 1 tot 10 free, the rest in the full version; the flag; ages 3-10', () => {
  assert.equal(meta.group, 'learning');
  assert.equal(meta.isLocked({ set: 's10' }, false), false);
  for (const set of ['s20', 's30', 'abc', 'skip']) {
    assert.equal(meta.isLocked({ set }, false), true, set);
    assert.equal(meta.isLocked({ set }, true), false, set);
  }
  assert.ok(GAMES.some((g) => g.id === 'puntjes'));
  assert.equal(RELEASE.puntjes, 'test');
  assert.deepEqual(GAME_AGES.puntjes, [3, 10]);
});

test('the pictures: drawn in code, no ids, url(#), <use>, style or text; every shape used', () => {
  const svgs = [tileSvg(), howSvg(), ...SET_IDS.map(setSvg), ...SHAPE_IDS.map((s) => finishedSvg(s, {}))];
  for (const s of svgs) {
    assert.doesNotMatch(s, /\sid=|url\(#|<use|style=|<text/, s.slice(0, 80));
  }
  const used = new Set(SET_IDS.flatMap((s) => SETS[s].pics.map((p) => p[0])));
  for (const s of SHAPE_IDS) assert.ok(used.has(s), `${s} is in a set`);
});

test('strings: every key in all five languages, the familiar form, no "wrong"; every part and picture named', () => {
  const T = allStrings();
  const keys = Object.keys(T.nl).filter((k) => k.startsWith('puntjes.') || k === 'games.puntjes');
  assert.ok(keys.length > 80);
  for (const lang of ['en', 'de', 'fr', 'es']) for (const k of keys) assert.ok(typeof T[lang][k] === 'string' && T[lang][k], `${lang} ${k}`);
  for (const k of keys) {
    assert.doesNotMatch(T.nl[k], /\b(fout|verkeerd|jammer|helaas)\b/i, `nl ${k}`);
    assert.doesNotMatch(T.en[k], /\b(wrong|oops|sorry)\b/i, `en ${k}`);
    assert.doesNotMatch(T.de[k], /\b(falsch|Sie|Ihr)\b/, `de ${k}`);
    assert.doesNotMatch(T.fr[k], /\b(vous|faux)\b/i, `fr ${k}`);
    assert.doesNotMatch(T.es[k], /\b(usted|incorrecto)\b/i, `es ${k}`);
    for (const lang of ['en', 'de', 'fr', 'es']) {
      const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
      assert.equal(ph(T[lang][k]), ph(T.nl[k]), `${lang} ${k}: the same placeholders`);
    }
  }
  const src = read('puntjes.js');
  for (const m of src.matchAll(/'(puntjes\.[\w.]+)'/g)) assert.ok(m[1] in T.nl, m[1]);
  for (const set of SET_IDS) assert.ok(`puntjes.set.${set}` in T.nl, set);
  for (const s of SHAPE_IDS) for (const k of [`puntjes.what.${s}`, `puntjes.pic.${s}`]) assert.ok(k in T.nl, k);
  for (const s of SHAPE_IDS) for (const r of R.pageOf(s).regions) assert.ok(`puntjes.part.${R.partKey(r.id)}` in T.nl, `${s}: ${r.id}`);
  for (const n of [1, 2, 3]) assert.ok(`puntjes.win${n}` in T.nl);
});

test('the shell: tile, loader, screens, back, Voorlezen on the how-to card and the status line', () => {
  const html = readWeb('index.html');
  for (const id of ['screen-puntjes-menu', 'screen-puntjes', 'screen-puntjes-kleur', 'puntjes-menu-back', 'puntjes-back', 'pj-help', 'pj-status', 'pj-board', 'pj-colour', 'pj-kleur-page', 'pj-palette', 'pj-parts', 'pj-undo', 'pj-done', 'pj-kleur-back']) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(html, /href="games\/puntjes\/puntjes\.css"/);
  assert.match(readWeb('js/game-loaders.js'), /puntjes: \(\) => import\('\.\.\/games\/puntjes\/puntjes\.js'\)\.then\(\(m\) => m\.createPuntjes\)/);
  const main = readWeb('js/main.js');
  assert.match(main, /import '\.\.\/games\/puntjes\/strings\.js';/);
  assert.match(main, /action === 'puntjes-menu'\) games\.puntjes\.leave\(\)/);
  assert.match(readWeb('js/tile-art.js'), /puntjes: "<svg/);
  assert.equal(backAction({ screen: 'puntjes' }), 'puntjes-menu');
  assert.equal(backAction({ screen: 'puntjes-kleur' }), 'puntjes-menu');
  assert.equal(backAction({ screen: 'puntjes-kleur', overlay: 'card' }), 'puntjes-menu');
  assert.equal(backAction({ screen: 'puntjes-menu' }), 'home');
  assert.deepEqual(PLAY_LINES.puntjes, ['#pj-status']);
  assert.match(read('puntjes.js'), /speak: true/);
});

test("colouring in is Kleurplaten's: colour-in.js and pageSvg, never a palette of its own; every part one closed path", () => {
  const src = read('puntjes.js');
  assert.match(src, /from '\.\.\/kleuren\/colour-in\.js'/);
  assert.doesNotMatch(src + read('art.js') + read('puntjes.css'), /PALETTE\s*=\s*\[|const COLOURS/);
  for (const s of SHAPE_IDS) {
    const page = R.pageOf(s);
    const ids = page.regions.map((r) => r.id);
    assert.equal(new Set(ids).size, ids.length, `${s}: unique part ids`);
    for (const r of page.regions) {
      assert.match(r.d, /^M[^M]*Z$/, `${s} ${r.id}: one closed path`);
      assert.match(r.id, /^[a-z]+\d*$/);
    }
  }
});

test('save: stars, howSeen and lastSet travel; the colours are not kept', () => {
  const out = sanitizePayload(JSON.parse('{"games":{"puntjes":{"stars":{"s10-1":3,"x":"y"},"howSeen":{"num":true},"lastSet":"abc"}}}'));
  assert.deepEqual(out.games.puntjes.stars, { 's10-1': 3 });
  assert.deepEqual(out.games.puntjes.howSeen, { num: true });
  assert.equal(out.games.puntjes.lastSet, 'abc');
  assert.doesNotMatch(read('puntjes.js'), /saveArt|saveDrawing/);
});

test('calm and private: no red, no network, no storage but storage.js, no timer that hurries; touch-action none', () => {
  const code = ['puntjes.js', 'rules.js', 'art.js', 'meta.js', 'pictures.js'].map(read).join('\n');
  assert.doesNotMatch(code, /fetch\(|XMLHttpRequest|localStorage|sessionStorage|indexedDB|speechSynthesis|new Audio|setInterval/);
  assert.match(read('puntjes.js'), /from '\.\.\/\.\.\/js\/storage\.js'/);
  assert.equal((read('puntjes.js').match(/setTimeout\(/g) || []).length, 1, 'one timeout: the win card after Klaar');
  const css = read('puntjes.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /#f[0-9a-f]0{4}\b|#e[0-9a-f]0{4}\b|#f00\b|\bred\b/i, 'no red');
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /\.pj-board \{[^}]*touch-action: none/);
});
