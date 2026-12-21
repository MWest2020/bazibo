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
import { drawingOf, flatten, colourOf } from '../web/games/puntjes/keep.js';
import { pack, decode, isDrawingText, GRID, MAX_FILLS } from '../web/games/tekenen/drawing.js';
import { PALETTE, WHITE } from '../web/games/kleuren/art.js';
import { INK } from '../web/games/kleuren/pictures.js';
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
  assert.ok([true, false].includes(RELEASE.puntjes)); // live on Mark's word of 21 Dec 2026 (false after a kill)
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
  for (const s of SHAPE_IDS) for (const smooth of [false, true]) {
    const page = R.pageOf(s, { smooth });
    const ids = page.regions.map((r) => r.id);
    assert.equal(new Set(ids).size, ids.length, `${s}: unique part ids`);
    for (const r of page.regions) {
      assert.match(r.d, /^M[^M]*Z$/, `${s} ${r.id}: one closed path`);
      assert.match(r.id, /^[a-z]+\d*$/);
    }
  }
});

test('save: stars, howSeen and lastSet travel; the colours are not kept in the game, only as a drawing in Tekenen', () => {
  const out = sanitizePayload(JSON.parse('{"games":{"puntjes":{"stars":{"s10-1":3,"x":"y"},"howSeen":{"num":true},"lastSet":"abc"}}}'));
  assert.deepEqual(out.games.puntjes.stars, { 's10-1': 3 });
  assert.deepEqual(out.games.puntjes.howSeen, { num: true });
  assert.equal(out.games.puntjes.lastSet, 'abc');
  const src = read('puntjes.js');
  assert.doesNotMatch(src, /saveArt|saveGameOption\(meta\.id, '(fills|art)'/);
  assert.equal((src.match(/store\.saveDrawing\(/g) || []).length, 1, 'one saveDrawing: Bewaar bij mijn tekeningen');
  assert.match(src, /store\.saveDrawing\(TEKENEN, id, text\)/, "only into Tekenen's album");
  assert.match(src, /const TEKENEN = 'tekenen'/);
  assert.match(src, /mayKeep\(\{ owned: owned\(\), count: store\.countDrawings\(TEKENEN\)/, "Tekenen's own limits");
});

test('Bewaar bij mijn tekeningen: every picture, in any colours, becomes a drawing Tekenen can keep (Mark, 19 Dec 2026)', () => {
  const ink = colourOf(INK);
  assert.equal(ink.h, INK);
  assert.deepEqual(colourOf('#fff'), { c: WHITE });
  assert.deepEqual(colourOf(PALETTE[3]), { c: 3 });
  // a path's curves become points on them
  const [circle] = flatten('M90 100A10 10 0 1 0 110 100A10 10 0 1 0 90 100Z');
  assert.ok(circle.length > 12 && circle.every(([x, y]) => Math.abs(Math.hypot(x - 100, y - 100) - 10) < 1e-6));
  const [rr] = flatten('M10 0H30Q40 0 40 10V30H0V10Q0 0 10 0Z');
  assert.ok(rr.some(([x, y]) => x > 36 && y < 4) && rr.every(([x, y]) => x >= 0 && x <= 40 && y >= 0 && y <= 30));
  assert.ok(flatten('M0 0Q10 10 20 0T40 0')[0].some(([x, y]) => x > 25 && x < 35 && y < -4), 'T mirrors the last control point');
  assert.deepEqual(flatten('M10 10A5 5 0 0 1 10 10L20 10'), [[[10, 10], [20, 10]]], 'an arc to its own start is nothing (never NaN)');
  let n = 0;
  for (const shape of SHAPE_IDS) for (const smooth of [false, true]) {
    const page = R.pageOf(shape, { smooth });
    const parts = page.regions.filter((r) => r.line !== false);
    for (const scheme of [0, 1, 2]) {
      // three ways to colour: nothing, every part another colour (the background too), and white here and there
      const fills = {};
      if (scheme) page.regions.forEach((r, i) => (fills[r.id] = scheme === 2 && i % 3 === 1 ? WHITE : (i * 5 + scheme) % WHITE));
      const items = drawingOf(shape, fills, { smooth });
      const text = pack(items);
      assert.ok(isDrawingText(text), `${shape} ${scheme}: a drawing Tekenen keeps`);
      assert.ok(text.length < 4000, `${shape}: small (${text.length})`);
      const back = decode(text);
      const strokes = back.filter((it) => it.k === 's');
      const fillItems = back.filter((it) => it.k === 'f');
      assert.ok(strokes.length >= parts.length, `${shape}: every part's outline`);
      assert.ok(strokes.slice(0, 3).every((it) => it.h === INK && it.r === 1), `${shape}: outlines in the page's ink, unsmoothed`);
      assert.ok(fillItems.length <= MAX_FILLS);
      assert.ok(back.every((it) => (it.pts || [[it.x, it.y]]).every(([x, y]) => x >= 0 && y >= 0 && x < GRID && y < GRID)));
      // the colours: one fill or more for each coloured part, in its colour, and none for a white or blank one
      const want = new Set(Object.entries(fills).filter(([, c]) => c !== WHITE).map(([, c]) => c));
      const got = new Set(fillItems.map((it) => it.c));
      for (const c of got) assert.ok(want.has(c), `${shape} ${scheme}: a fill in ${c} that no part has`);
      for (const r of page.regions) {
        const c = fills[r.id];
        if (Number.isInteger(c) && c !== WHITE) assert.ok(got.has(c), `${shape} ${scheme}: ${r.id} in ${c} has no fill`);
      }
      if (!scheme) assert.equal(fillItems.length, 0, `${shape}: nothing coloured, nothing filled`);
      // every fill starts clear of every outline (half the brush and a little more), so its flood is the piece's
      const outlines = items.filter((it) => it.k === 's' && it.h === INK && it.z === 1);
      for (const f of fillItems) {
        for (const o of outlines) {
          for (let k = 0; k < o.pts.length; k++) {
            const [ax, ay] = o.pts[k];
            const [bx, by] = o.pts[Math.min(k + 1, o.pts.length - 1)];
            const dx = bx - ax;
            const dy = by - ay;
            const l2 = dx * dx + dy * dy;
            const t = l2 ? Math.max(0, Math.min(1, ((f.x - ax) * dx + (f.y - ay) * dy) / l2)) : 0;
            assert.ok(Math.hypot(f.x - ax - t * dx, f.y - ay - t * dy) > 33 + 8, `${shape} ${scheme}: a fill on a line at ${f.x},${f.y}`);
          }
        }
      }
      // the fills come after the outlines (the flood stops at them) and before the deco
      const firstFill = back.findIndex((it) => it.k === 'f');
      if (firstFill >= 0) assert.ok(back.slice(0, firstFill).length >= parts.length && back.slice(0, firstFill).every((it) => it.k === 's'));
      n++;
    }
  }
  console.log(`puntjes: ${n} coloured pictures made into drawings`);
});

test('calm and private: no red, no network, no storage but storage.js, no timer that hurries; touch-action none', () => {
  const code = ['puntjes.js', 'rules.js', 'art.js', 'meta.js', 'pictures.js', 'keep.js'].map(read).join('\n');
  assert.doesNotMatch(code, /fetch\(|XMLHttpRequest|localStorage|sessionStorage|indexedDB|speechSynthesis|new Audio|setInterval/);
  assert.match(read('puntjes.js'), /from '\.\.\/\.\.\/js\/storage\.js'/);
  assert.equal((read('puntjes.js').match(/setTimeout\(/g) || []).length, 1, 'one timeout: the win card after Klaar');
  const css = read('puntjes.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /#f[0-9a-f]0{4}\b|#e[0-9a-f]0{4}\b|#f00\b|\bred\b/i, 'no red');
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /\.pj-board \{[^}]*touch-action: none/);
});

test("'puntjes-glad' (Mark, 21 Dec 2026: \"Dat mag smooth, met de dots in lichtgrijs\"): round parts smooth, every dot on the drawing, the dots light grey", async () => {
  const { ROUND, SMOOTH, smoothPath } = await import('../web/games/puntjes/pictures.js');
  assert.equal(RELEASE['puntjes-glad'], true);
  // off: every board and every page exactly as before
  for (const id of ALL_IDS) assert.deepEqual(R.boardFor(id, { smooth: false }), R.boardFor(id), id);
  for (const s of SHAPE_IDS) {
    assert.deepEqual(R.pageOf(s, { smooth: false }), R.pageOf(s), s);
    assert.deepEqual(R.pageOf(s).regions.slice(1).map((r) => r.d), SHAPES[s].parts.map(([, d]) => d), `${s}: off, the parts as drawn`);
  }
  // on: only the round parts change, to curves, with the same ids; the straight pictures stay as they are
  for (const s of SHAPE_IDS) {
    const before = R.pageOf(s).regions;
    const after = R.pageOf(s, { smooth: true }).regions;
    assert.deepEqual(after.map((r) => r.id), before.map((r) => r.id), `${s}: the same parts`);
    after.forEach((r, i) => {
      if (SMOOTH[s] && SMOOTH[s][r.id]) assert.match(r.d, /^M[\d. ]+(C[\d. -]+)+Z$/, `${s} ${r.id}: curves`);
      else assert.equal(r.d, before[i].d, `${s} ${r.id}: unchanged`);
    });
    if (!ROUND[s]) assert.ok(!SMOOTH[s], `${s}: no round outline, nothing redrawn`);
  }
  for (const s of ['hart', 'ijsje', 'paddenstoel', 'kat', 'vlinder', 'vis']) assert.ok(ROUND[s] && SMOOTH[s], `${s} is drawn smooth`);
  // a smooth line through two corners is the straight side between them
  assert.equal(smoothPath([[0, 0], [30, 0], [30, 30]], [0, 1, 2]), 'M0 0C10 0 20 0 30 0C30 10 30 20 30 30C20 20 10 10 0 0Z');
  // every dot of every round picture lies on its drawing's line (within half a page unit), and the board still works
  const segD = (p, a, b) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  };
  let checked = 0;
  for (const id of ALL_IDS) {
    const b = R.boardFor(id, { smooth: true });
    if (!ROUND[b.pic.shape]) {
      assert.deepEqual(b, R.boardFor(id), `${id}: not round, the same board`);
      continue;
    }
    const lines = R.pageOf(b.pic.shape, { smooth: true }).regions.slice(1).flatMap((r) => flatten(r.d));
    b.dots.forEach((d, i) => {
      let m = Infinity;
      for (const s of lines) for (let k = 1; k < s.length; k++) m = Math.min(m, segD(d, s[k - 1], s[k]));
      assert.ok(m < 0.5, `${id}: dot ${i + 1} is ${m.toFixed(2)} off the drawing`);
    });
    // the corners stay where they were
    const corners = R.boardFor(id).dots.filter((p) => SHAPES[b.pic.shape].outline.some((q) => q[0] === p[0] && q[1] === p[1]));
    for (const c of corners) assert.ok(b.dots.some((p) => p[0] === c[0] && p[1] === c[1]), `${id}: corner ${c} kept`);
    checked++;
  }
  assert.ok(checked >= 12, `${checked} round pictures checked`);
  // the board: the flag read where the board and the page are made; once closed the line goes and the dots stay, light grey
  const src = read('puntjes.js');
  assert.match(src, /boardFor\(id, \{ smooth: isOn\('puntjes-glad'\) \}\)/);
  assert.match(src, /pageOf\(game\.pic\.shape, \{ smooth: isOn\('puntjes-glad'\) \}\)/);
  assert.match(src, /drawingOf\(g\.pic\.shape, g\.fills, \{ smooth: isOn\('puntjes-glad'\) \}\)/);
  assert.match(src, /classList\.toggle\('glad', isOn\('puntjes-glad'\)\)/);
  assert.match(read('art.js'), /pageOf\(shapeId, \{ smooth: isOn\('puntjes-glad'\) \}\)/);
  const css = read('puntjes.css');
  assert.match(css, /\.pj-board\.glad\.done \.pj-lines \{ opacity: 0; \}/);
  assert.match(css, /\.pj-board\.glad\.done \.pj-dot \{ opacity: 1; \}/);
  const grey = /\.pj-board\.glad\.done \.pj-dot \.pj-dot-mark \{ background: #([0-9a-f]{6})/.exec(css);
  assert.ok(grey, 'the dots in light grey');
  const [r, g, bl] = [1, 3, 5].map((i) => parseInt(grey[1].slice(i - 1, i + 1), 16));
  assert.ok(Math.min(r, g, bl) >= 0xb0 && Math.max(r, g, bl) - Math.min(r, g, bl) <= 0x10, `#${grey[1]} is a light grey`);
});
