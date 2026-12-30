// Tegeltjes (id `stapeltjes`): the free-tile rule, the deal, the bulb's pair, stars, meta, the drawings, calm words in every
// language and the save. Completability (every deal of every age finished, also by random children) is in
// tests/stapeltjes.solvable.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AGES, AGE_IDS, ALL_PICTURES, START_PAIRS, places, geometry, isFree, freeTiles, freePairs, deal, reshuffle, hintPair, clearingOrder, starsFor, layoutOf, rng, covered } from '../web/games/stapeltjes/rules.js';
import { meta } from '../web/games/stapeltjes/meta.js';
import { tileSvg, howSvg, layoutArt } from '../web/games/stapeltjes/art.js';
import { THEMES } from '../web/games/memory/art.js';
import { sanitizePayload } from '../web/js/transfer.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/stapeltjes/strings.js';
import '../web/games/memory/strings.js';

const src = (p) => readFileSync(new URL(`../web/games/stapeltjes/${p}`, import.meta.url), 'utf8');
const lay = (rows, more = []) => ({ id: 't', layers: [{ dx: 0, dy: 0, rows }, ...more.map((l) => ({ dx: 0, dy: 0, ...l }))] });

test('a tile is free when nothing lies on it and its left or right side is open', () => {
  // one row of three: the ends are free, the middle is not; with the left end gone the middle is
  const g = geometry(places(lay(['xxx'])));
  assert.deepEqual(freeTiles([true, true, true], g), [0, 2]);
  assert.equal(isFree(1, [false, true, true], g), true);
  assert.equal(isFree(1, [true, true, false], g), true);
  assert.equal(isFree(0, [false, true, true], g), false, 'a tile that is gone is not free');
  // a tile on top of the middle of three: the middle is held in; the top one is free
  const pl = places(lay(['xxx'], [{ dx: 2, rows: ['x'] }]));
  const g2 = geometry(pl);
  assert.deepEqual(pl[3], { x: 2, y: 0, z: 1 });
  assert.deepEqual(freeTiles([true, true, true, true], g2), [0, 2, 3]);
  // the top one gone, the middle is still held by both its neighbours
  assert.equal(isFree(1, [true, true, true, false], g2), false);
  assert.equal(isFree(1, [false, true, true, false], g2), true);
  // a tile half over two others holds both in
  const g3 = geometry(places(lay(['xx'], [{ dx: 1, rows: ['x'] }])));
  assert.deepEqual(g3.above[0], [2]);
  assert.deepEqual(g3.above[1], [2]);
  assert.deepEqual(freeTiles([true, true, true], g3), [2]);
  // two rows: neighbours count only in the same row (or overlapping in height)
  const g4 = geometry(places(lay(['xx', 'xx'])));
  assert.deepEqual(freeTiles([true, true, true, true], g4), [0, 1, 2, 3]);
});

test('every layout: tiles rest fully on the layer under them, never overlap, an even number, and fit a phone', () => {
  for (const age of AGE_IDS) {
    for (const l of AGES[age].layouts) {
      const pl = places(l);
      const g = geometry(pl);
      assert.equal(pl.length % 2, 0, `${age} ${l.id}`);
      for (let i = 0; i < pl.length; i++) {
        for (let j = i + 1; j < pl.length; j++) {
          const a = pl[i];
          const b = pl[j];
          assert.ok(!(a.z === b.z && Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2), `${l.id}: ${i} and ${j} overlap`);
        }
        const p = pl[i];
        if (p.z === 0) continue;
        for (const [qx, qy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
          const cx = p.x + qx;
          const cy = p.y + qy;
          assert.ok(pl.some((b) => b.z === p.z - 1 && cx >= b.x && cx < b.x + 2 && cy >= b.y && cy < b.y + 2), `${l.id}: tile ${i} hangs over nothing`);
        }
      }
      assert.ok(g.w / 2 <= 6 && g.h / 2 <= 5, `${l.id} is ${g.w / 2} by ${g.h / 2} tiles`);
      assert.ok(g.depth <= 2, `${l.id}: at most two layers for children`);
      assert.equal(layoutOf(age, l.id), l);
    }
  }
  assert.equal(layoutOf('a3', 'kasteel'), null, 'a layout belongs to its age');
});

test('the ages: 6 pairs flat for 3-5, 10 to 12 for 6-7, 16 to 20 for 8-10, two layers from 6, a real second layer of four or more', () => {
  const pairs = (age) => AGES[age].layouts.map((l) => places(l).length / 2);
  const layers = (age) => AGES[age].layouts.map((l) => l.layers.length);
  assert.deepEqual(pairs('a3'), [6, 6, 6]);
  assert.deepEqual(layers('a3'), [1, 1, 1]);
  for (const n of pairs('a6')) assert.ok(n >= 10 && n <= 12);
  for (const n of pairs('a8')) assert.ok(n >= 16 && n <= 20);
  assert.ok(layers('a6').every((n) => n === 2) && layers('a8').every((n) => n === 2));
  for (const age of ['a6', 'a8']) for (const l of AGES[age].layouts) assert.ok(places(l).filter((p) => p.z === 1).length >= 4, `${l.id}: a real second layer`);
  // 3-5: at least six of the twelve tiles free at the start (a child sees choices at once)
  for (const l of AGES.a3.layouts) assert.ok(freeTiles(places(l).map(() => true), geometry(places(l))).length >= 6, l.id);
  // every picture is one of Paartjes' (its name and drawing exist), and an age has enough for its biggest stack
  const paartjes = new Set([...THEMES.fruit, ...THEMES.book, ...THEMES.shapes]);
  for (const age of AGE_IDS) {
    for (const p of AGES[age].pictures) assert.ok(paartjes.has(p), p);
    assert.ok(AGES[age].pictures.length >= Math.max(...pairs(age)), age);
  }
  assert.equal(new Set(ALL_PICTURES).size, ALL_PICTURES.length);
});

test('a deal: deterministic, every picture exactly one pair, and its own order a way to clear it', () => {
  for (const age of AGE_IDS) {
    for (const l of AGES[age].layouts) {
      const d = deal(age, l.id, 12345);
      assert.ok(!d.places.some((p) => p.z > 1));
      assert.deepEqual(deal(age, l.id, 12345).pics, d.pics);
      assert.equal(d.layout, l.id);
      const count = new Map();
      for (const p of d.pics) count.set(p, (count.get(p) ?? 0) + 1);
      assert.ok([...count.values()].every((c) => c === 2), `${l.id}: each picture twice`);
      const on = d.places.map(() => true);
      for (const [a, b] of d.order) {
        assert.ok(isFree(a, on, d.geo) && isFree(b, on, d.geo) && d.pics[a] === d.pics[b]);
        on[a] = false;
        on[b] = false;
      }
      assert.ok(!on.some(Boolean));
    }
  }
  // no layout named: the seed picks one of the age's
  const ids = new Set(Array.from({ length: 40 }, (_, s) => deal('a8', null, s + 1).layout));
  assert.equal(ids.size, 3);
});

test('the bulb\'s pair is always free and the same picture; reshuffle keeps every picture a pair and is solvable', () => {
  const d = deal('a8', 'kasteel', 99);
  const on = d.places.map(() => true);
  const r = rng(7);
  while (on.some(Boolean)) {
    const [a, b] = hintPair(on, d.pics, d.geo, d.order);
    assert.ok(isFree(a, on, d.geo) && isFree(b, on, d.geo) && d.pics[a] === d.pics[b]);
    const ps = freePairs(on, d.pics, d.geo);
    const [x, y] = ps[Math.floor(r() * ps.length)];
    on[x] = false;
    on[y] = false;
    if (!on.some(Boolean)) break;
    const next = reshuffle(on, d.pics, d.geo, 5);
    const left = d.pics.filter((_, i) => on[i]).sort();
    assert.deepEqual(next.pics.filter((_, i) => on[i]).sort(), left, 'the same pictures, dealt again');
    // its order clears what is left, each pair free and the same picture when taken
    const o = on.slice();
    for (const [x, y] of next.order) {
      assert.ok(isFree(x, o, d.geo) && isFree(y, o, d.geo) && next.pics[x] === next.pics[y]);
      o[x] = false;
      o[y] = false;
    }
    assert.ok(!o.some(Boolean));
    assert.ok(clearingOrder(on, d.geo, rng(3)), 'the places can still be cleared');
  }
  assert.equal(hintPair(on, d.pics, d.geo, d.order), null);
});

test('every deal starts with two pairs or more to choose from, and partners seldom lie side by side', () => {
  for (const age of AGE_IDS) {
    for (const l of AGES[age].layouts) {
      let side = 0;
      let all = 0;
      for (let s = 1; s <= 300; s++) {
        const d = deal(age, l.id, s * 7919);
        const on = d.places.map(() => true);
        assert.ok(freePairs(on, d.pics, d.geo).length >= START_PAIRS[age], `${l.id} seed ${s}`);
        for (const [a, b] of d.order) {
          all++;
          if (d.geo.left[a].includes(b) || d.geo.right[a].includes(b)) side++;
        }
      }
      assert.ok(side / all < 0.2, `${l.id}: ${Math.round((100 * side) / all)}% of pairs side by side`);
    }
  }
});

test('covered: a tile is hidden only when every quarter of it lies under a tile of the layer up', () => {
  // a tile straight on top hides the one under it; a tile half over two hides neither
  const pl = places(lay(['xxx'], [{ dx: 0, rows: ['x'] }]));
  const g = geometry(pl);
  assert.equal(covered(0, [true, true, true, true], g, pl), true);
  assert.equal(covered(0, [true, true, true, false], g, pl), false);
  const pl2 = places(lay(['xx'], [{ dx: 1, rows: ['x'] }]));
  const g2 = geometry(pl2);
  assert.equal(covered(0, [true, true, true], g2, pl2), false);
  assert.equal(covered(1, [true, true, true], g2, pl2), false);
});

test('stars count only the light bulb', () => {
  assert.deepEqual([0, 1, 2, 3, 9].map(starsFor), [3, 2, 2, 1, 1]);
});

test('meta: 3-5 is free, 6-7 and 8-10 in the full version', () => {
  assert.equal(meta.isLocked({ age: 'a3' }, false), false);
  assert.equal(meta.isLocked({ age: 'a6' }, false), true);
  assert.equal(meta.isLocked({ age: 'a8' }, false), true);
  assert.equal(meta.isLocked({ age: 'a8' }, true), false);
  assert.equal(meta.group, 'puzzles');
});

test('the drawings: no ids, url(#), <use>, style or text', () => {
  for (const svg of [tileSvg(), howSvg(), howSvg(true), ...AGE_IDS.flatMap((a) => AGES[a].layouts.map(layoutArt))]) {
    assert.doesNotMatch(svg, /\sid=|url\(#|<use|style=|<text/);
  }
});

test('calm: no timers that change play, no "fout", no speech, no storage outside storage.js; every language', () => {
  const js = src('stapeltjes.js') + src('rules.js');
  // 8-10: the ring never comes by itself (the bulb only); tiles never narrower than 48 px
  assert.match(src('stapeltjes.js'), /IDLE_MS = \{ a3: \d+, a6: \d+, a8: 0 \}/);
  assert.match(src('stapeltjes.js'), /MIN_CELL = 48;/);
  assert.match(src('stapeltjes.js'), /MIN_CELL_NARROW = 44;/);
  assert.doesNotMatch(js, /setInterval|speechSynthesis|localStorage|sessionStorage|indexedDB|fetch\(|XMLHttpRequest|Math\.random/);
  assert.doesNotMatch(src('rules.js'), /document|window\./, 'rules.js is pure');
  const T = allStrings();
  const keys = Object.keys(T.nl).filter((k) => k.startsWith('stapeltjes.') || k === 'games.stapeltjes');
  assert.ok(keys.length > 40);
  for (const lang of ['nl', 'en', 'de', 'fr', 'es', 'cs', 'sv', 'tr']) {
    for (const k of keys) {
      const v = T[lang][k];
      assert.ok(v, `${lang} ${k}`);
      assert.doesNotMatch(v, /\b(fout|wrong|falsch|faux|erreur|incorrect[oa]?|špatně|fel|yanlış)\b/i, `${lang} ${k}`);
      assert.deepEqual([...v.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort(), [...T.nl[k].matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort(), `${lang} ${k}: the same placeholders`);
      // a {name} stands alone: never an ending glued on (Turkish, Czech)
      assert.doesNotMatch(v, /\{name\}[\p{L}'’]/u, `${lang} ${k}`);
    }
    for (const p of ALL_PICTURES) assert.ok(T[lang][`memory.pic.${p}`], `${lang}: the picture's name ${p}`);
  }
  // the name: Tegeltjes and its plain word for tiles in each language (Mark, mail 30 Dec 2026, 01:59: "In Bazibo mag het
  // Tegeltjes heten of zo"; Mahjong is Cortibo's); never mahjong, never the name of a product
  const NAME = { nl: 'Tegeltjes', en: 'Tiles', de: 'Plättchen', fr: 'Tuiles', es: 'Fichas', cs: 'Destičky', sv: 'Brickor', tr: 'Taş Eşleştirme' };
  for (const lang of Object.keys(T)) {
    if (NAME[lang]) for (const k of ['games.stapeltjes', 'stapeltjes.menu', 'stapeltjes.howTitle']) assert.equal(T[lang][k], NAME[lang], `${lang} ${k}`);
    for (const k of keys) if (T[lang][k]) assert.doesNotMatch(T[lang][k], /mah.?jong|shanghai|titans|solitaire|microsoft/i, `${lang} ${k}`);
  }
});

test('the save travels: random counts, howSeen, lastAge', () => {
  const out = sanitizePayload(JSON.parse('{"games":{"stapeltjes":{"random":{"a3":2,"a8":"x"},"howSeen":{"a3":true},"lastAge":"a6"}}}'));
  assert.deepEqual(out.games.stapeltjes.random, { a3: 2 });
  assert.equal(out.games.stapeltjes.lastAge, 'a6');
  assert.deepEqual(out.games.stapeltjes.howSeen, { a3: true });
});
